# EventIQ - Product Requirements Document

## 1. Concept & Vision

EventIQ is an AI-powered event intelligence platform that transforms event knowledge into meaningful connections. The application enables event creators to build knowledge bases from event content and allows attendees to discover relevant connections, ask AI-powered questions, and generate networking introductions. The experience should feel like a premium AI conference companion—sophisticated, fast, and delightfully intelligent.

## 2. Design Language

### Aesthetic Direction
Professional AI Conference aesthetic—clean, sophisticated, with subtle AI-inspired elements. Think Stripe meets Vercel meets a premium conference app.

### Color Palette
- Primary: `#6366F1` (Indigo)
- Secondary: `#3B82F6` (Blue)
- Success: `#10B981` (Green)
- Warning: `#F59E0B` (Orange)
- Error: `#EF4444` (Red)
- Background: `#0F172A` (Dark slate)
- Surface: `#1E293B` (Elevated surface)
- Text Primary: `#F8FAFC`
- Text Secondary: `#94A3B8`

### Typography
- Display: Inter (Google Fonts) - Weight 700 for headings
- Body: Inter - Weight 400-500 for content
- Monospace: JetBrains Mono for codes and technical elements

### Spatial System
- Base unit: 8px
- Spacing scale: 8px, 16px, 24px, 32px, 48px, 64px
- Border radius: 12px (cards), 8px (buttons), 16px (modals)
- Max content width: 480px (mobile-first)

### Motion Philosophy
- Subtle fade-ins on page transitions (200ms ease-out)
- Staggered list animations (50ms delay between items)
- Micro-interactions on buttons (scale 0.98 on press)
- Loading states with pulsing skeletons

## 3. Layout & Structure

### Navigation Flow
```
Landing Page
├── Create Event
└── Join Event
    └── Event Dashboard (Creator)
        ├── Upload Content
        ├── Questions
        └── Insights
    └── Attendee Event Home
        ├── Ask Question
        ├── AI Profile
        ├── Match Results
        │   └── Introduction Generator
        └── Speaker Assistant (Question Answer)
```

### Page Structure
- Mobile-first single column layout
- Max width 480px centered
- Sticky headers where appropriate
- Bottom action buttons for primary CTAs

## 4. Features & Interactions

### Landing Page (/ )
- Logo and tagline display
- Two primary CTAs: Create Event, Join Event
- Footer with hackathon demo badge

### Create Event (/create-event)
- Form fields: Event Name, Event Description
- Submit creates event and shows:
  - Event Code (6-character alphanumeric)
  - QR Code
  - Continue button to dashboard

### Event Dashboard (/events/:eventId)
- Top header with event name, code, QR, copy link
- Stats row: Attendees, Questions, Matches, AI Answers
- Sections: Upload Content, Questions, Insights

### Upload Content (Component)
- Card layout with 4 upload options:
  - Upload Transcript (PDF, TXT, DOCX)
  - Upload PPT
  - Upload Audio
  - Paste Summary
- Process button triggers analysis
- Success shows extracted topics

### Join Event (/join)
- Form: Event Code, Name, Role (dropdown), Interests
- Role options: Student, Developer, Researcher, Founder, Professional, Other
- Success redirects to attendee home

### Attendee Event Home (/events/:eventId/home)
- Welcome card with name, role, interests
- Quick actions: Ask Question, View Matches, Generate Introduction
- Sections: Recent Questions, AI Profile, Top Event Topics

### Ask Question (/events/:eventId/questions)
- Large textarea for question input
- Submit shows question with status
- "AI Answer Available" status badge

### AI Profile (/profile)
- Generated profile summary card
- Interest tags
- Suggested topics and connections

### Match Results (/matches)
- Match cards with score (percentage)
- Confidence badge
- Reason for match
- Generate Introduction action

### Introduction Generator (/introduction/:matchId)
- AI-generated introduction message
- Copy and Regenerate actions

### Speaker Assistant (/questions/:questionId)
- Question card
- AI Answer card with sources
- Confidence score
- Sources: Transcript, Summary, Slides

### Event Insights (/events/:eventId/insights)
- Overview cards: Attendees, Questions, Matches, AI Answers
- Audience breakdown pie chart
- Top interests tag cloud
- Most asked topics bar chart
- AI-generated engagement summary

### Empty States
- No Attendees: "No attendees have joined yet."
- No Questions: "No questions submitted yet."
- No Matches: "Generate matches to discover connections."
- No Content: "Upload content to build your event knowledge base."

### Loading States
- Content Processing: "Processing Event Knowledge..."
- Profile Generation: "Generating AI Profile..."
- Match Generation: "Finding Relevant Connections..."
- Answer Generation: "Searching Event Knowledge..."

## 5. Component Inventory

### Button
- Variants: primary, secondary, ghost
- States: default, hover (brightness increase), active (scale 0.98), disabled (opacity 0.5), loading (spinner)
- Size: min-height 48px for touch targets

### Input/Textarea
- Dark surface background
- Border on focus (primary color)
- Placeholder text styling
- Error state with red border and message

### Card
- Surface background with subtle border
- 12px border radius
- Padding 24px
- Shadow on hover for interactive cards

### Stats Card
- Icon + number + label
- Compact layout
- Accent color for numbers

### Tag/Badge
- Pill shape (full border radius)
- Various colors for different types
- Confidence badges with percentage

### QR Code
- Generated SVG
- Sufficient contrast
- Downloadable

### Progress/Loading
- Skeleton screens with pulse animation
- Spinner for button loading states
- Progress bar for uploads

## 6. Technical Approach

### Framework
- React 18 with Vite
- React Router for navigation
- Tailwind CSS for styling
- Lucide React for icons

### State Management
- React Context for global state (event, user)
- Local state for UI interactions
- Mock data for demo purposes

### Routing Structure
```
/                           - Landing Page
/create-event               - Create Event
/events/:eventId            - Event Dashboard (Creator)
/join                       - Join Event
/events/:eventId/home       - Attendee Event Home
/events/:eventId/questions  - Ask Question
/profile                    - AI Profile
/matches                    - Match Results
/introduction/:matchId      - Introduction Generator
/questions/:questionId      - Speaker Assistant
/events/:eventId/insights   - Event Insights
```

### Data Models (Mock)
- Event: { id, name, description, code, attendees, questions, content }
- User: { id, name, role, interests, profile }
- Question: { id, text, status, answer, sources, confidence }
- Match: { id, userId, score, reason, introduction }
