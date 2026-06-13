export const mockEvent = {
  id: '1',
  name: 'AI Healthcare Summit 2024',
  description: 'Exploring the intersection of artificial intelligence and healthcare',
  code: 'AIHS24',
  createdAt: new Date('2024-01-15'),
  attendees: [
    { id: '1', name: 'Alex Chen', role: 'Student', interests: ['Healthcare AI', 'AI Agents'] },
    { id: '2', name: 'Dr. Sarah Johnson', role: 'Researcher', interests: ['Medical Imaging', 'Drug Discovery'] },
    { id: '3', name: 'Michael Park', role: 'Developer', interests: ['AI Agents', 'Healthcare AI'] },
    { id: '4', name: 'Emily Rodriguez', role: 'Founder', interests: ['Startups', 'Healthcare AI'] },
  ],
  questions: [],
  content: [
    {
      id: 'content-1',
      title: 'Healthcare AI Summit Keynote.pdf',
      contentType: 'TRANSCRIPT',
      filePath: 'Healthcare AI Summit Keynote.pdf',
      status: 'processed',
      uploadedAt: new Date('2024-01-15T09:00:00')
    },
    {
      id: 'content-2',
      title: 'Medical Imaging Research Slides.pptx',
      contentType: 'PPT',
      filePath: 'Medical Imaging Research Slides.pptx',
      status: 'processed',
      uploadedAt: new Date('2024-01-15T09:12:00')
    },
    {
      id: 'content-3',
      title: 'Event Summary.docx',
      contentType: 'SUMMARY',
      filePath: 'Event Summary.docx',
      status: 'processed',
      uploadedAt: new Date('2024-01-15T09:24:00')
    }
  ],
  topics: ['Healthcare AI', 'Medical Imaging', 'AI Agents', 'Drug Discovery'],
  stats: {
    attendees: 127,
    questions: 43,
    matches: 89,
    aiAnswers: 38
  }
}

export const mockUser = {
  id: '1',
  name: 'Alex Chen',
  role: 'Student',
  interests: ['Healthcare AI', 'AI Agents', 'Startups'],
  profile: 'Student interested in Healthcare AI and AI Agents. Passionate about applying AI to solve healthcare challenges and building innovative startups.',
  questions: [],
  matches: []
}

export const mockQuestions = [
  {
    id: 'q1',
    text: 'What are the latest advances in medical imaging AI?',
    userId: '1',
    createdAt: new Date('2024-01-15T10:30:00'),
    status: 'answered',
    answer: {
      text: 'Recent advances in medical imaging AI include transformer-based architectures that achieve 95% accuracy in detecting early-stage tumors, self-supervised learning methods that reduce labeled data requirements by 70%, and federated learning approaches enabling privacy-preserving model training across hospitals. Notably, multi-modal models combining CT, MRI, and pathology images are showing promising results in comprehensive disease diagnosis.',
      sources: ['Transcript', 'Summary', 'Slides'],
      confidence: 92
    }
  },
  {
    id: 'q2',
    text: 'How can AI agents improve patient monitoring?',
    userId: '2',
    createdAt: new Date('2024-01-15T11:15:00'),
    status: 'answered',
    answer: {
      text: 'AI agents in patient monitoring can analyze vital signs in real-time, predict potential complications hours before they occur, and automate routine documentation tasks. Key applications include early sepsis detection, glucose level prediction for diabetes management, and intelligent alarm systems that reduce false positives by 80%, allowing nurses to focus on critical cases.',
      sources: ['Transcript', 'Summary'],
      confidence: 87
    }
  },
  {
    id: 'q3',
    text: 'What startup opportunities exist in healthcare AI?',
    userId: '3',
    createdAt: new Date('2024-01-15T14:00:00'),
    status: 'pending',
    answer: null
  }
]

export const mockMatches = [
  {
    id: 'm1',
    userId: '1',
    matchedUserId: '2',
    matchedUser: {
      name: 'Dr. Sarah Johnson',
      role: 'Researcher',
      interests: ['Medical Imaging', 'Drug Discovery', 'Healthcare AI']
    },
    score: 92,
    reason: 'Strong overlap in Healthcare AI and Medical Imaging research interests.',
    introduction: 'Hi Dr. Sarah, I attended your session on AI in medical imaging and was fascinated by your work on transformer architectures. As a student researching Healthcare AI applications, I would love to connect and learn more about your current projects.'
  },
  {
    id: 'm2',
    userId: '1',
    matchedUserId: '4',
    matchedUser: {
      name: 'Emily Rodriguez',
      role: 'Founder',
      interests: ['Startups', 'Healthcare AI', 'AI Agents']
    },
    score: 85,
    reason: 'Shared interest in Healthcare AI and startups ecosystem.',
    introduction: 'Hi Emily, your startup journey in Healthcare AI is very inspiring. I am building a project focused on AI Agents in healthcare and would love to hear about your experience navigating the healthcare AI space.'
  },
  {
    id: 'm3',
    userId: '1',
    matchedUserId: '3',
    matchedUser: {
      name: 'Michael Park',
      role: 'Developer',
      interests: ['AI Agents', 'Healthcare AI', 'Machine Learning']
    },
    score: 78,
    reason: 'Both interested in building AI Agents solutions.',
    introduction: 'Hi Michael, I saw your work on AI agent frameworks and found it very relevant to my research. Would love to exchange ideas about building autonomous agents for healthcare applications.'
  }
]

export const mockInsights = {
  attendeeBreakdown: [
    { label: 'Students', value: 45, color: '#6366F1' },
    { label: 'Developers', value: 28, color: '#3B82F6' },
    { label: 'Researchers', value: 15, color: '#10B981' },
    { label: 'Founders', value: 8, color: '#F59E0B' },
    { label: 'Professionals', value: 4, color: '#EF4444' }
  ],
  topInterests: [
    { label: 'Healthcare AI', count: 89 },
    { label: 'AI Agents', count: 67 },
    { label: 'Medical Imaging', count: 54 },
    { label: 'Drug Discovery', count: 38 },
    { label: 'Startups', count: 29 }
  ],
  mostAskedTopics: [
    { label: 'Healthcare AI', count: 18 },
    { label: 'Medical Imaging', count: 14 },
    { label: 'Drug Discovery', count: 11 },
    { label: 'AI Agents', count: 8 },
    { label: 'Regulations', count: 5 }
  ],
  engagementSummary: 'Audience showed strongest interest in Medical Imaging and AI Agents, with Healthcare AI being the overarching theme. Students represented the largest attendee segment (45%), followed by developers (28%). The Q&A sessions saw high engagement with 43 questions submitted, 89% of which received AI-powered answers with an average confidence score of 87%.'
}

export const mockAvailableEvents = [
  {
    id: 'ev-101',
    name: 'Healthcare AI Builders Summit',
    code: 'HAIB24',
    speakerName: 'Dr. Sarah Johnson',
    topics: ['Healthcare AI', 'Medical Imaging', 'Clinical AI'],
    description: 'A demo event focused on practical healthcare AI use cases and applied research.'
  },
  {
    id: 'ev-102',
    name: 'Agentic Systems Forum',
    code: 'AGNT24',
    speakerName: 'Michael Park',
    topics: ['AI Agents', 'Automation', 'Developer Tools'],
    description: 'Talks and panels around autonomous workflows, copilots, and agent orchestration.'
  },
  {
    id: 'ev-103',
    name: 'Startup Connect for AI',
    code: 'STRT24',
    speakerName: 'Emily Rodriguez',
    topics: ['Startups', 'Healthcare AI', 'Fundraising'],
    description: 'A networking-led event for founders building AI-first products and partnerships.'
  },
  {
    id: 'ev-104',
    name: 'Research Frontiers in Medical Imaging',
    code: 'MEDI24',
    speakerName: 'Prof. Daniel Kim',
    topics: ['Medical Imaging', 'Healthcare AI', 'Research'],
    description: 'Research sessions on imaging models, multimodal diagnostics, and clinical validation.'
  }
]
