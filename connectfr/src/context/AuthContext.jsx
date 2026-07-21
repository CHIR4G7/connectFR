import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

// Fetches the public.profiles row for a given auth user id. Returns null if
// it doesn't exist yet (shouldn't normally happen — the handle_new_user
// trigger creates it in the same transaction as the auth.users signup — but
// we handle it defensively rather than throwing).
async function fetchProfile(userId) {
  if (!userId) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) {
    if (error.code !== 'PGRST116') {
      // eslint-disable-next-line no-console
      console.error('Failed to load profile:', error.message)
    }
    return null
  }

  return data
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [initializing, setInitializing] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)

  const loadProfile = useCallback(async (userId) => {
    setProfileLoading(true)
    const data = await fetchProfile(userId)
    setProfile(data)
    setProfileLoading(false)
    return data
  }, [])

  useEffect(() => {
    let isMounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return
      setSession(data.session)
      if (data.session?.user?.id) {
        loadProfile(data.session.user.id)
      }
      setInitializing(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)
      if (nextSession?.user?.id) {
        loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => {
      isMounted = false
      listener?.subscription?.unsubscribe()
    }
  }, [loadProfile])

  // role picker only ever offers 'student' or 'speaker' — nobody can
  // self-register as admin, the handle_new_user trigger silently downgrades
  // any 'admin' request to 'student' server-side regardless of what's sent.
  const signUp = useCallback(async ({ email, password, fullName, role }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
        },
      },
    })

    if (error) throw error

    // If email confirmation is enabled on this Supabase project, signUp()
    // succeeds but returns no session until the user clicks the confirm
    // link — the caller needs to know which case it is.
    const needsEmailConfirmation = !data.session

    if (data.session) {
      setSession(data.session)
      await loadProfile(data.session.user.id)
    }

    return { needsEmailConfirmation, user: data.user }
  }, [loadProfile])

  const signIn = useCallback(async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    setSession(data.session)
    await loadProfile(data.session.user.id)
    return data
  }, [loadProfile])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(() => {
    if (!session?.user?.id) return Promise.resolve(null)
    return loadProfile(session.user.id)
  }, [session, loadProfile])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    initializing,
    profileLoading,
    isAuthenticated: !!session,
    isAdmin: profile?.role === 'admin',
    isSpeaker: profile?.role === 'speaker',
    isVerifiedSpeaker: profile?.role === 'speaker' && profile?.speaker_status === 'verified',
    isStudent: profile?.role === 'student',
    signUp,
    signIn,
    signOut,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
