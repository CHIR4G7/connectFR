# EventIQ - Technical Architecture

## 1. Project Structure

```
/connectfr
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── context/
│   │   └── EventContext.jsx
│   ├── components/
│   │   ├── Layout.jsx
│   │   ├── Button.jsx
│   │   ├── Card.jsx
│   │   ├── Input.jsx
│   │   ├── StatsCard.jsx
│   │   ├── Tag.jsx
│   │   ├── QRCode.jsx
│   │   ├── Skeleton.jsx
│   │   └── EmptyState.jsx
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── CreateEvent.jsx
│   │   ├── EventDashboard.jsx
│   │   ├── UploadContent.jsx
│   │   ├── JoinEvent.jsx
│   │   ├── AttendeeHome.jsx
│   │   ├── AskQuestion.jsx
│   │   ├── AIProfile.jsx
│   │   ├── MatchResults.jsx
│   │   ├── IntroductionGenerator.jsx
│   │   ├── SpeakerAssistant.jsx
│   │   └── EventInsights.jsx
│   └── data/
│       └── mockData.js
```

## 2. Tech Stack

- **Build Tool**: Vite
- **Framework**: React 18
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **QR Code**: qrcode.react

## 3. Dependencies

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "lucide-react": "^0.294.0",
    "qrcode.react": "^3.1.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0",
    "tailwindcss": "^3.3.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

## 4. Design Tokens

### Colors
```css
--primary: #6366F1
--secondary: #3B82F6
--success: #10B981
--warning: #F59E0B
--error: #EF4444
--background: #0F172A
--surface: #1E293B
--surface-elevated: #334155
--text-primary: #F8FAFC
--text-secondary: #94A3B8
--border: #475569
```

### Spacing
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px
- 2xl: 48px
- 3xl: 64px

### Typography
- Font family: Inter (Google Fonts)
- H1: 32px / 700
- H2: 24px / 700
- H3: 20px / 600
- Body: 16px / 400
- Small: 14px / 400
- Caption: 12px / 400

## 5. Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| / | LandingPage | Entry point |
| /create-event | CreateEvent | Event creation |
| /events/:eventId | EventDashboard | Creator dashboard |
| /join | JoinEvent | Attendee onboarding |
| /events/:eventId/home | AttendeeHome | Attendee dashboard |
| /events/:eventId/questions | AskQuestion | Submit questions |
| /profile | AIProfile | View AI profile |
| /matches | MatchResults | View matches |
| /introduction/:matchId | IntroductionGenerator | Generate intro |
| /questions/:questionId | SpeakerAssistant | AI answer view |
| /events/:eventId/insights | EventInsights | View insights |

## 6. Context Structure

### EventContext
```javascript
{
  currentEvent: Event | null,
  currentUser: User | null,
  setCurrentEvent: fn,
  setCurrentUser: fn,
  createEvent: fn,
  joinEvent: fn,
  addQuestion: fn,
  generateProfile: fn,
  generateMatches: fn
}
```

## 7. Mock Data Structure

### Event
```javascript
{
  id: string,
  name: string,
  description: string,
  code: string,
  createdAt: Date,
  attendees: User[],
  questions: Question[],
  content: Content[],
  topics: string[],
  stats: {
    attendees: number,
    questions: number,
    matches: number,
    aiAnswers: number
  }
}
```

### User
```javascript
{
  id: string,
  name: string,
  role: string,
  interests: string[],
  profile: string,
  questions: Question[],
  matches: Match[]
}
```

### Question
```javascript
{
  id: string,
  text: string,
  userId: string,
  createdAt: Date,
  status: 'pending' | 'answered',
  answer: {
    text: string,
    sources: string[],
    confidence: number
  }
}
```

### Match
```javascript
{
  id: string,
  userId: string,
  matchedUserId: string,
  score: number,
  reason: string,
  introduction: string
}
```
