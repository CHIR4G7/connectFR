import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { EventProvider } from './context/EventContext'
import Layout from './components/Layout'
import LandingPage from './pages/LandingPage'
import CreateEvent from './pages/CreateEvent'
import EventDashboard from './pages/EventDashboard'
import JoinEvent from './pages/JoinEvent'
import AttendeeHome from './pages/AttendeeHome'
import AskQuestion from './pages/AskQuestion'
import AIProfile from './pages/AIProfile'
import MatchResults from './pages/MatchResults'
import IntroductionGenerator from './pages/IntroductionGenerator'
import SpeakerAssistant from './pages/SpeakerAssistant'
import EventInsights from './pages/EventInsights'
import EventDocuments from './pages/EventDocuments'
import EventsList from './pages/EventsList'

function App() {
  return (
    <EventProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/create-event" element={<CreateEvent />} />
            <Route path="/events" element={<EventsList />} />
            <Route path="/events/:eventId" element={<EventDashboard />} />
            <Route path="/join" element={<JoinEvent />} />
            <Route path="/events/:eventId/home" element={<AttendeeHome />} />
            <Route path="/events/:eventId/questions" element={<AskQuestion />} />
            <Route path="/profile" element={<AIProfile />} />
            <Route path="/matches" element={<MatchResults />} />
            <Route path="/introduction/:matchId" element={<IntroductionGenerator />} />
            <Route path="/questions/:questionId" element={<SpeakerAssistant />} />
            <Route path="/events/:eventId/insights" element={<EventInsights />} />
            <Route path="/events/:eventId/documents" element={<EventDocuments />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </EventProvider>
  )
}

export default App
