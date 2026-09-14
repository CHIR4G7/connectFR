import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { EventProvider } from './context/EventContext'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import HomeRoute from './components/HomeRoute'
import Login from './pages/auth/Login'
import SignUp from './pages/auth/SignUp'
import CreateEvent from './pages/CreateEvent'
import EventDashboard from './pages/EventDashboard'
import EventDetail from './pages/EventDetail'
import AttendeeHome from './pages/AttendeeHome'
import AskQuestion from './pages/AskQuestion'
import CompleteProfile from './pages/CompleteProfile'
import MatchResults from './pages/MatchResults'
import IntroductionGenerator from './pages/IntroductionGenerator'
import SpeakerAssistant from './pages/SpeakerAssistant'
import EventInsights from './pages/EventInsights'
import EventDocuments from './pages/EventDocuments'
import EventsList from './pages/EventsList'

function App() {
  return (
    <AuthProvider>
      <EventProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              {/* Public for signed-out visitors; redirects to /events for
                  signed-in users — see HomeRoute. */}
              <Route path="/" element={<HomeRoute />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />

              {/* Admin only — only admins create/manage events (see RLS design) */}
              <Route
                path="/create-event"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <CreateEvent />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/events/:eventId"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <EventDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/events/:eventId/insights"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <EventInsights />
                  </ProtectedRoute>
                }
              />

              {/* Speaker (or admin) only — uploading event content */}
              <Route
                path="/events/:eventId/documents"
                element={
                  <ProtectedRoute allowedRoles={['speaker', 'admin']}>
                    <EventDocuments />
                  </ProtectedRoute>
                }
              />

              {/* Any signed-in user */}
              <Route
                path="/events"
                element={
                  <ProtectedRoute>
                    <EventsList />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/events/:eventId/details"
                element={
                  <ProtectedRoute>
                    <EventDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/events/:eventId/home"
                element={
                  <ProtectedRoute>
                    <AttendeeHome />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/events/:eventId/questions"
                element={
                  <ProtectedRoute>
                    <AskQuestion />
                  </ProtectedRoute>
                }
              />
              {/* AI-generated profile summary depended on old backend routes
                  that no longer exist (see backend2) — removed rather than
                  left as a broken page. Redirect covers old bookmarks/links. */}
              <Route path="/profile" element={<Navigate to="/profile/complete" replace />} />
              <Route
                path="/profile/complete"
                element={
                  <ProtectedRoute>
                    <CompleteProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/matches"
                element={
                  <ProtectedRoute>
                    <MatchResults />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/introduction/:matchId"
                element={
                  <ProtectedRoute>
                    <IntroductionGenerator />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/questions/:questionId"
                element={
                  <ProtectedRoute>
                    <SpeakerAssistant />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Layout>
        </BrowserRouter>
      </EventProvider>
    </AuthProvider>
  )
}

export default App
