import { createContext, useContext, useState, useCallback } from 'react'
import { mockEvent, mockUser, mockQuestions, mockMatches } from '../data/mockData'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from './AuthContext'

const EventContext = createContext(null)
// Only the AI/compute endpoints (content upload+ingest, RAG query/answer,
// match/introduction generation, profile generation) still live on the
// FastAPI backend — plain event/attendee CRUD below talks to Supabase
// directly instead. See backend2/docs/api.md for the current split.
const BACKEND_URL = 'http://localhost:8000/api'

async function apiRequest(path, options = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const errorMessage =
      payload?.detail?.message ||
      payload?.message ||
      payload?.detail ||
      'Request failed'
    throw new Error(errorMessage)
  }

  return payload?.data ?? payload
}

// Accepts either Supabase's raw column shape (title, event_code, created_at)
// or the older camelCase shape some AI endpoints still return, and folds
// both into one normalized shape the pages render.
function normalizeEvent(event) {
  if (!event) return null
  return {
    ...mockEvent,
    id: event.id,
    name: event.title ?? event.name,
    title: event.title ?? event.name,
    description: event.description ?? '',
    code: event.event_code ?? event.eventCode ?? event.code,
    eventCode: event.event_code ?? event.eventCode ?? event.code,
    qrCodeUrl: event.qrCodeUrl ?? null,
    content: event.content ?? event.contents ?? [],
    createdAt: event.created_at ?? event.createdAt ?? new Date().toISOString()
  }
}

function normalizeContent(content, fallback = {}) {
  if (!content) return null

  return {
    id: content.id ?? content.contentId ?? fallback.id ?? `${Date.now()}-${Math.random()}`,
    title: content.title ?? content.fileName ?? content.filePath ?? fallback.title ?? 'Untitled document',
    contentType: content.contentType ?? content.content_type ?? fallback.contentType ?? 'SUMMARY',
    filePath: content.filePath ?? content.file_path ?? fallback.filePath ?? content.title ?? '',
    status: (content.status ?? content.processingStatus ?? fallback.status ?? 'processed').toLowerCase(),
    uploadedAt: content.uploadedAt ?? content.createdAt ?? fallback.uploadedAt ?? new Date().toISOString()
  }
}

function normalizeQuestion(question) {
  if (!question) return null

  const answerSources = Array.isArray(question.answer?.sources)
    ? question.answer.sources.map((source) => {
        if (typeof source === 'string') return source
        return source.content_type || source.contentType || 'Source'
      })
    : []

  return {
    id: question.id,
    text: question.questionText ?? question.text ?? question.question,
    status: (question.status ?? question.questionStatus ?? 'open').toLowerCase(),
    createdAt: question.createdAt ?? new Date().toISOString(),
    answer: question.answer
      ? {
          text: question.answer.answer,
          confidence: Math.round(question.answer.confidence ?? 0),
          sources: answerSources
        }
      : null
  }
}

export function EventProvider({ children }) {
  const { user, profile } = useAuth()
  const [currentEvent, setCurrentEvent] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [events, setEvents] = useState([])
  const [questions, setQuestions] = useState([])
  const [matches, setMatches] = useState([])

  // Event create/list/join are now plain Supabase reads/writes, enforced by
  // RLS (see supabase/schema) — not the FastAPI backend, which no longer
  // has these routes at all.
  const createEvent = useCallback(async (name, description) => {
    const { data, error } = await supabase
      .from('events')
      .insert({ title: name, description })
      .select()
      .single()

    if (error) {
      // RLS silently returns "no rows" rather than a permissions error for
      // insert-with-check failures, so a null row here almost always means
      // "you're not an admin", not a network problem.
      throw new Error(error.message || 'Unable to create event (admin access required)')
    }

    const normalizedEvent = normalizeEvent(data)
    setEvents((prev) => [...prev, normalizedEvent])
    setCurrentEvent(normalizedEvent)
    return normalizedEvent
  }, [])

  const listEvents = useCallback(async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message || 'Unable to load events')

    const normalizedEvents = (data ?? []).map((event) => normalizeEvent(event))
    setEvents(normalizedEvents)
    return normalizedEvents
  }, [])

  const uploadEventContents = useCallback(async (eventId, files) => {
    const uploaded = await Promise.all(
      files.map((file) => {
        const extension = file.name.split('.').pop().toLowerCase()
        const contentType =
          extension === 'pdf' ? 'TRANSCRIPT' : extension === 'pptx' ? 'PPT' : 'SUMMARY'

        return apiRequest('/content', {
          method: 'POST',
          body: JSON.stringify({
            eventId,
            contentType,
            title: file.name,
            filePath: file.name
          })
        })
      })
    )

    const normalizedContent = uploaded.map((item, index) => {
      const file = files[index]
      const extension = file.name.split('.').pop().toLowerCase()
      const contentType =
        extension === 'pdf' ? 'TRANSCRIPT' : extension === 'pptx' ? 'PPT' : 'SUMMARY'

      return normalizeContent(item, {
        title: file.name,
        contentType,
        filePath: file.name
      })
    })

    setCurrentEvent((prev) => {
      if (!prev || prev.id !== eventId) return prev
      return {
        ...prev,
        content: [...(prev.content ?? []), ...normalizedContent]
      }
    })

    setEvents((prev) => prev.map((event) => (
      event.id === eventId
        ? { ...event, content: [...(event.content ?? []), ...normalizedContent] }
        : event
    )))

    return normalizedContent
  }, [])

  const uploadEventDocument = useCallback(async ({ eventId, speakerId = '1', title, file }) => {
    const formData = new FormData()
    formData.append('event_id', eventId)
    formData.append('speaker_id', speakerId)
    formData.append('title', title)
    formData.append('file', file)

    const response = await fetch(`${BACKEND_URL}/content/content/upload`, {
      method: 'POST',
      headers: {
        accept: 'application/json'
      },
      body: formData
    })

    const payload = await response.json().catch(() => null)

    if (!response.ok) {
      const errorMessage =
        payload?.detail?.message ||
        payload?.message ||
        payload?.detail ||
        'Document upload failed'
      throw new Error(errorMessage)
    }

    const uploadedDocument = payload?.data ?? payload
    const extension = file.name.split('.').pop()?.toLowerCase()
    const contentType =
      extension === 'pptx' ? 'PPT' : extension === 'pdf' ? 'TRANSCRIPT' : 'SUMMARY'

    const normalizedDocument = normalizeContent(uploadedDocument, {
      id: uploadedDocument?.documentId,
      title: uploadedDocument?.fileName ?? title,
      contentType,
      filePath: uploadedDocument?.fileName ?? file.name,
      status: uploadedDocument?.status ?? 'COMPLETED',
      uploadedAt: new Date().toISOString()
    })

    normalizedDocument.chunkCount = uploadedDocument?.chunkCount ?? 0
    normalizedDocument.vectorCollection = uploadedDocument?.vectorCollection ?? ''
    normalizedDocument.backupMarkdownPath = uploadedDocument?.backupMarkdownPath ?? ''

    setCurrentEvent((prev) => {
      if (!prev || `${prev.id}` !== `${eventId}`) return prev
      return {
        ...prev,
        content: [normalizedDocument, ...(prev.content ?? [])]
      }
    })

    setEvents((prev) => prev.map((event) => (
      `${event.id}` === `${eventId}`
        ? { ...event, content: [normalizedDocument, ...(event.content ?? [])] }
        : event
    )))

    return uploadedDocument
  }, [])

  // Joining is now: look up the event by code, then insert (or reuse) an
  // event_participants row for the *already signed-in* user — name/role/
  // interests are no longer collected here, they live on the profile from
  // signup. RLS requires the caller to be authenticated with role
  // student/speaker (or admin) for the insert to succeed.
  const joinEvent = useCallback(async (code) => {
    if (!user?.id) {
      throw new Error('You must be signed in to join an event')
    }

    const { data: eventRow, error: eventError } = await supabase
      .from('events')
      .select('*')
      .eq('event_code', code)
      .single()

    if (eventError || !eventRow) {
      throw new Error('Event not found — check the code and try again')
    }

    const normalizedEvent = normalizeEvent(eventRow)

    let participant
    const { data: inserted, error: insertError } = await supabase
      .from('event_participants')
      .insert({ event_id: eventRow.id, user_id: user.id })
      .select()
      .single()

    if (insertError) {
      // 23505 = unique_violation -> already joined this event, not a real error
      if (insertError.code === '23505') {
        const { data: existing, error: existingError } = await supabase
          .from('event_participants')
          .select('*')
          .eq('event_id', eventRow.id)
          .eq('user_id', user.id)
          .single()

        if (existingError || !existing) {
          throw new Error(insertError.message || 'Unable to join event')
        }
        participant = existing
      } else {
        throw new Error(insertError.message || 'Unable to join event')
      }
    } else {
      participant = inserted
    }

    const normalizedUser = {
      ...mockUser,
      id: participant.id,
      attendeeId: participant.id,
      userId: user.id,
      name: profile?.full_name || mockUser.name,
      role: profile?.role || mockUser.role,
      interests: Array.isArray(profile?.interests) ? profile.interests : []
    }

    setCurrentEvent(normalizedEvent)
    setCurrentUser(normalizedUser)

    return {
      event: normalizedEvent,
      user: normalizedUser
    }
  }, [user, profile])

  const addQuestion = useCallback(async (text) => {
    if (!currentEvent?.id) {
      throw new Error('No active event selected')
    }

    const createdQuestion = await apiRequest('/questions', {
      method: 'POST',
      body: JSON.stringify({
        eventId: currentEvent.id,
        attendeeId: currentUser?.id ?? null,
        question: text
      })
    })

    const answeredQuestion = await apiRequest(`/questions/${createdQuestion.questionId}/answer`, {
      method: 'POST'
    })

    const normalizedQuestion = {
      id: createdQuestion.questionId,
      text,
      status: 'answered',
      createdAt: new Date().toISOString(),
      answer: {
        text: answeredQuestion.answer,
        confidence: Math.round(answeredQuestion.confidence ?? 0),
        sources: answeredQuestion.sources ?? []
      }
    }

    setQuestions((prev) => [normalizedQuestion, ...prev])
    return normalizedQuestion
  }, [currentEvent, currentUser])

  const generateProfile = useCallback(async () => {
    if (!currentUser?.id) return null

    const profile = await apiRequest(`/attendees/${currentUser.id}/profile/generate`, {
      method: 'POST'
    })

    return {
      ...currentUser,
      interests: profile.interests ?? currentUser.interests,
      profile: profile.summary
    }
  }, [currentUser])

  const generateMatches = useCallback(() => {
    const generatedMatches = mockMatches.map(m => ({
      ...m,
      id: Date.now().toString() + m.id
    }))
    setMatches(generatedMatches)
    return generatedMatches
  }, [])

  const getQuestionById = useCallback(async (id) => {
    const existingQuestion = questions.find((q) => q.id === id)
    if (existingQuestion) {
      return existingQuestion
    }

    try {
      const question = await apiRequest(`/questions/${id}`)
      const normalizedQuestion = normalizeQuestion(question)

      setQuestions((prev) => {
        if (prev.some((item) => item.id === normalizedQuestion.id)) {
          return prev
        }
        return [normalizedQuestion, ...prev]
      })

      return normalizedQuestion
    } catch (error) {
      return mockQuestions.find((q) => q.id === id) || null
    }
  }, [questions])

  const getMatchById = useCallback((id) => {
    return matches.find(m => m.id === id) || mockMatches.find(m => m.id === id)
  }, [matches])

  const value = {
    backendUrl: BACKEND_URL,
    currentEvent,
    currentUser,
    events,
    questions,
    matches,
    setCurrentEvent,
    setCurrentUser,
    createEvent,
    listEvents,
    uploadEventContents,
    uploadEventDocument,
    joinEvent,
    addQuestion,
    generateProfile,
    generateMatches,
    getQuestionById,
    getMatchById
  }

  return (
    <EventContext.Provider value={value}>
      {children}
    </EventContext.Provider>
  )
}

export function useEvent() {
  const context = useContext(EventContext)
  if (!context) {
    throw new Error('useEvent must be used within an EventProvider')
  }
  return context
}
