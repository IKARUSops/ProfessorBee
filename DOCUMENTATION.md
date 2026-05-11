# AIRE-Bee — Comprehensive Project Documentation

> **Version:** 1.0  
> **Last Updated:** 2025-07  
> **Project Status:** Production-Ready  
> **Maintainer:** AIRELab Development Team

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [Architecture & System Design](#3-architecture--system-design)
4. [Project Structure](#4-project-structure)
5. [3D Bee Avatar System](#5-3d-bee-avatar-system)
6. [Backend API Reference](#6-backend-api-reference)
7. [Frontend Components & UI](#7-frontend-components--ui)
8. [State Management](#8-state-management)
9. [Database Schema](#9-database-schema)
10. [AI & SDK Integration](#10-ai--sdk-integration)
11. [Styling & Animations](#11-styling--animations)
12. [Accessibility](#12-accessibility)
13. [Environment & Deployment](#13-environment--deployment)
14. [Known Issues & Limitations](#14-known-issues--limitations)
15. [Development Guide](#15-development-guide)
16. [Future Roadmap](#16-future-roadmap)

---

## 1. Project Overview

**AIRE-Bee** is an interactive AI application featuring a 3D animated nerdy bee avatar that serves as a research assistant and ambassador for **Dr. Fatima T. Zahra's** work at **AIRELab** (AI in Research and Education Lab). The bee engages users in real-time conversation about topics including child psychology, AI in education, algorithmic fairness, culturally responsive AI, and socially just interventions for children.

### Key Capabilities

| Feature | Description |
|---------|-------------|
| **3D Animated Bee** | Procedurally built Three.js bee with 5 animation states, mouse tracking, and lip sync |
| **AI Chat with RAG** | LLM-powered conversations enriched with real-time web search (RAG) about Dr. Zahra's research |
| **SSE Streaming** | Server-Sent Events for token-by-token real-time AI responses |
| **Text-to-Speech** | AI-generated speech with lip-synced bee animation |
| **Voice Input** | Web Speech API for speech-to-text input (Chrome/Edge) |
| **Dark Mode** | Full theme support with smooth circular reveal transitions |
| **Knowledge Graph** | Interactive SVG-based research relationship visualization |
| **Image Generation** | AI-generated educational illustrations from research concepts |
| **Chat Persistence** | Prisma + SQLite for persistent conversation history |
| **Conversation Management** | Bookmarks, export, share, search, statistics, session history |
| **World-Class Visuals** | 50+ CSS animations, glassmorphism, particle effects, confetti, cursor trails |

### Persona

AIRE-Bee has a carefully crafted personality:
- **Adorable and enthusiastic** — loves buzzing about research
- **Nerdy and knowledgeable** — wears glasses because it reads ALL the papers
- **Bee puns** — "Buzz-tastic!", "Let me un-bee-lievably help you!", "Sweet as honey!"
- **Warm and approachable** — especially when discussing children and education
- **Professional** — when discussing serious research topics

---

## 2. Tech Stack & Dependencies

### Core Framework

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Next.js** | 16.x | Full-stack React framework with App Router |
| **React** | 19.x | UI library with concurrent features |
| **TypeScript** | 5.x | Type-safe development |
| **Tailwind CSS** | 4.x | Utility-first CSS framework |

### 3D & Animation

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Three.js** | 0.184.x | 3D rendering engine |
| **@react-three/fiber** | 9.x | React renderer for Three.js |
| **@react-three/drei** | 10.x | Useful helpers for R3F |
| **Framer Motion** | 12.x | React animation library |

### UI & Component Library

| Technology | Version | Purpose |
|-----------|---------|---------|
| **shadcn/ui** | New York style | Pre-built accessible components |
| **Radix UI** | Various | Headless UI primitives |
| **Lucide React** | 0.525+ | Icon library |
| **next-themes** | 0.4.x | Dark mode management |
| **sonner** | 2.x | Toast notifications |

### State & Data

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Zustand** | 5.x | Client-side state management |
| **TanStack Query** | 5.x | Server state management |
| **Prisma** | 6.x | ORM for database operations |
| **SQLite** | — | Embedded database for chat history |

### AI & SDK

| Technology | Version | Purpose |
|-----------|---------|---------|
| **z-ai-web-dev-sdk** | 0.0.17 | Unified AI SDK (LLM, TTS, ASR, Image Gen, Web Search, Page Reader) |

### Additional Libraries

| Technology | Version | Purpose |
|-----------|---------|---------|
| **react-markdown** | 10.x | Markdown rendering in chat messages |
| **remark-gfm** | 4.x | GitHub Flavored Markdown support |
| **react-syntax-highlighter** | 15.x | Code syntax highlighting |
| **date-fns** | 4.x | Date formatting and manipulation |
| **uuid** | 11.x | Session ID generation |
| **zod** | 4.x | Schema validation |
| **sharp** | 0.34.x | Image processing |

---

## 3. Architecture & System Design

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (Client)                         │
│  ┌───────────────┐  ┌───────────────┐  ┌────────────────────┐ │
│  │  React Three  │  │   Chat UI     │  │  Decorative        │ │
│  │  Fiber (3D)   │  │   (Framer     │  │  Components        │ │
│  │  Bee Avatar   │  │    Motion)    │  │  (Particles, etc.) │ │
│  └───────┬───────┘  └───────┬───────┘  └────────────────────┘ │
│          │                  │                                   │
│  ┌───────┴──────────────────┴──────────────────────────────┐   │
│  │              Zustand Store (chat-store.ts)               │   │
│  │  messages | animationState | sessionId | bookmarks | ... │   │
│  └──────────────────────┬──────────────────────────────────┘   │
│                         │ API Calls                             │
└─────────────────────────┼─────────────────────────────────────┘
                          │
┌─────────────────────────┼─────────────────────────────────────┐
│                   Next.js API Routes                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ /chat    │ │ /tts     │ │ /asr     │ │ /suggestions     │ │
│  │ (SSE)    │ │          │ │          │ │                  │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────────────┘ │
│       │             │            │             │               │
│  ┌────┴─────┐ ┌────┴─────┐ ┌────┴─────┐ ┌────┴─────────────┐ │
│  │/knowledge│ │/generate │ │/knowledge│ │ /history          │ │
│  │          │ │  -image  │ │  -graph  │ │ (GET/DELETE)      │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────────────┘ │
│       │             │            │             │               │
│  ┌────┴─────────────┴────────────┴─────────────┴─────────────┐ │
│  │              z-ai-web-dev-sdk (Singleton)                  │ │
│  │  LLM Chat | Web Search | TTS | ASR | Image Gen            │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │              Prisma ORM → SQLite Database                 │ │
│  │  ChatSession | ChatMessage                                │ │
│  └───────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User sends message** → Frontend captures via input or voice
2. **POST /api/chat** with `stream: true` → SSE connection established
3. **RAG enrichment** → Web search fetches context about Dr. Zahra's research
4. **LLM generates response** → Tokens streamed back via SSE
5. **Response parsed** → Extract `text` + `emotion` from structured JSON
6. **Bee animates** → `animationState` and `mouthOpen` drive 3D avatar
7. **TTS plays** → POST /api/tts generates audio, synced with lip movement
8. **Suggestions** → POST /api/suggestions generates 3 follow-up questions
9. **Persistence** → Messages saved to SQLite via Prisma (non-blocking)

---

## 4. Project Structure

```
/home/z/my-project/
├── prisma/
│   └── schema.prisma           # Database schema (ChatSession, ChatMessage)
├── db/
│   └── custom.db               # SQLite database file
├── public/
│   ├── images/
│   │   ├── bee-avatar.png      # Generated bee avatar image
│   │   ├── bee-icon.png        # Favicon
│   │   └── honeycomb-bg.png    # Honeycomb background pattern
│   ├── logo.svg                # SVG logo
│   └── robots.txt              # Search engine directives
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout (ThemeProvider, fonts, metadata)
│   │   ├── page.tsx            # Main page (entire UI in one client component)
│   │   ├── globals.css         # Global styles, 50+ animations, theme variables
│   │   └── api/
│   │       ├── chat/route.ts           # Main chat endpoint (SSE streaming)
│   │       ├── tts/route.ts            # Text-to-speech generation
│   │       ├── asr/route.ts            # Speech-to-text fallback
│   │       ├── knowledge/route.ts      # Web search for RAG context
│   │       ├── suggestions/route.ts    # LLM-generated follow-up questions
│   │       ├── history/route.ts        # Chat session persistence (GET/DELETE)
│   │       ├── generate-image/route.ts # AI image generation
│   │       ├── knowledge-graph/route.ts # Research relationship graph
│   │       └── read-web/route.ts       # Web content extraction
│   ├── components/
│   │   ├── bee/
│   │   │   ├── BeeAvatar.tsx    # 3D procedural bee (588 lines)
│   │   │   └── BeeScene.tsx     # R3F Canvas wrapper with lighting & background
│   │   ├── theme-provider.tsx   # next-themes ThemeProvider wrapper
│   │   └── ui/                  # shadcn/ui components (40+ components)
│   ├── hooks/
│   │   ├── use-speech-recognition.ts  # Web Speech API hook
│   │   ├── use-mobile.ts              # Mobile viewport detection
│   │   └── use-toast.ts               # Toast notification hook
│   └── lib/
│       ├── zai.ts               # ZAI SDK singleton + system prompt
│       ├── chat-store.ts        # Zustand store for all chat state
│       ├── db.ts                # Prisma client singleton
│       └── utils.ts             # Utility functions (cn, etc.)
├── Caddyfile                    # Reverse proxy gateway config
├── next.config.ts               # Next.js configuration
├── tailwind.config.ts           # Tailwind CSS configuration
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Dependencies and scripts
└── worklog.md                   # Development worklog (handover document)
```

---

## 5. 3D Bee Avatar System

### Overview

The bee is built **entirely with Three.js primitives** (no external 3D models). It is rendered inside a React Three Fiber `<Canvas>` and consists of multiple sub-components, each managing its own animation state.

### Component Hierarchy

```
BeeScene (Canvas + Lighting + Background)
  └── BeeAvatar (Main group - body float/sway)
      ├── Abdomen (sphere + 3 stripe torus rings + stinger cone)
      ├── Thorax (sphere)
      ├── Wing (left)  — MeshPhysicalMaterial with transmission/iridescence
      ├── Wing (right) — MeshPhysicalMaterial with transmission/iridescence
      ├── Leg x6 (upper + lower cylinder segments)
      └── HeadGroup (mouse-tracking head rotation)
          ├── Head sphere
          ├── Cheek blush x2 (pink translucent spheres)
          ├── Eye (left) — pupil tracking + blink animation
          ├── Eye (right) — pupil tracking + blink animation
          ├── Glasses — 2 torus rings + bridge + temple arms + lens glass
          ├── Antenna (left) — cylinder + tip ball, twitch on thinking
          ├── Antenna (right) — cylinder + tip ball, twitch on thinking
          └── Mouth — sphere + inner mouth (scales with mouthOpen prop)
```

### Animation States

The bee supports 5 animation states controlled via the `animationState` prop:

| State | Float | Sway | Wing Flutter | Head Tilt | Body Bob | Behavior |
|-------|-------|------|--------------|-----------|----------|----------|
| **idle** | Gentle sin wave (0.1 amp) | Subtle (0.03) | Normal (8Hz, 0.2 amp) | None | Normal | Relaxed floating |
| **thinking** | Faster (0.08 amp, 2.8Hz) | Less (0.02) | Slow (4Hz, 0.1 amp) | Tilted 0.2z, -0.1x | Faster (1.5x) | Head tilt, antenna twitch |
| **talking** | Medium (0.06 amp) | Side-to-side (0.06) | Fast (12Hz, 0.25 amp) | None | Moderate (1.2x) | Mouth sync with `mouthOpen` |
| **happy** | Energetic (0.2 amp, 3.5Hz) | Wide (0.08) | Rapid (16Hz, 0.35 amp) | None | Strong (2x) | Bouncing, rotation, upward |
| **serious** | Minimal (0.03 amp) | Very little (0.01) | Very slow (2Hz, 0.05) | Bowed 0.12x | Subdued (0.5x) | Lower altitude, subdued |

### Animation Architecture

- **All animation values** are managed inside `useFrame` hooks using `useRef` (not `useState`) to comply with React 19's `react-hooks/refs` lint rule
- **Smooth transitions** between states use `lerp()` interpolation at various rates (0.05–0.15)
- **Blink animation** is self-contained within each `Eye` component with randomized intervals (2–5 seconds)
- **Antenna twitch** is self-contained within `Antenna` component, triggered by `thinking` state
- **Mouse tracking** interpolates head rotation and pupil position toward cursor position at 0.06 rate

### Color Palette

| Element | Hex Code | Description |
|---------|----------|-------------|
| Body Yellow | `#FFB800` | Primary bee body color |
| Body Yellow Light | `#FFD54F` | Thorax (lighter yellow) |
| Stripes | `#1a1a2e` | Dark stripe bands |
| Stripes Dark | `#2d2d44` | Dark variant |
| Eye White | `#FFFFFF` | Sclera |
| Pupil | `#1a1a2e` | Iris/pupil |
| Glasses Frame | `#333333` | Nerdy glasses (metallic) |
| Wing Color | `#b4c8ff` | Iridescent transparent wings |
| Antennae | `#4a3728` | Brown antenna stems |
| Mouth | `#1a1a2e` | Dark inner mouth |
| Stinger | `#2d2d44` | Tail stinger |

### BeeScene Configuration

- **Camera**: Position `[0, 0.5, 3.5]`, FOV 40, front-facing slightly above eye level
- **Lighting**:
  - Ambient: warm `#fff5e6` at 0.5 intensity
  - Directional: key light at `[3, 5, 4]`, 1.2 intensity
  - Point light: warm fill `#ffe0b2` at `[-2, 2, 3]`
  - Rim light: subtle purple `#e1bee7` at `[0, 1, -3]`
- **Background**: Custom shader gradient (lavender-white → honey-white), lerps to dark purple → dark amber in dark mode
- **Environment**: `city` preset at 0.15 intensity for subtle wing reflections
- **DPR**: 1–2 (auto-scaled based on device)

### Wing Rendering

Wings use `MeshPhysicalMaterial` with advanced properties:
```typescript
transmission: 0.85    // Glass-like transparency
roughness: 0.05       // Very smooth
iridescence: 1.0      // Rainbow reflection effect
iridescenceIOR: 1.3   // Index of refraction
iridescenceThicknessRange: [100, 400]  // Thin-film interference
side: THREE.DoubleSide // Visible from both sides
```

---

## 6. Backend API Reference

### Base URL

All API routes are served under `/api/` via Next.js App Router.

---

### `POST /api/chat`

The main conversation endpoint. Supports both regular JSON responses and SSE streaming.

**Request Body:**

```typescript
{
  message: string;      // Required, 1-2000 chars
  sessionId?: string;   // Optional, for conversation continuity
  stream?: boolean;     // Optional, default false. If true, returns SSE
}
```

**Non-streaming Response (200):**

```typescript
{
  text: string;         // Parsed response text
  emotion: string;      // "happy" | "serious" | "thinking" | "idle"
  sessionId: string;    // Session identifier
  sources?: Array<{     // Optional web search sources
    title: string;
    url: string;
  }>;
}
```

**SSE Streaming Response (200):**

Content-Type: `text/event-stream`

```
data: {"type": "connected"}\n\n
data: {"type": "token", "content": "..."}\n\n
data: {"type": "token", "content": "..."}\n\n
...
data: {"type": "done", "emotion": "happy", "text": "...", "sources": [...], "sessionId": "..."}\n\n
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 400 | Missing/empty message, or message > 2000 chars |
| 500 | LLM generation failure |

**Internal Flow:**

1. Validate input
2. Load session history from in-memory Map or fallback to Prisma DB
3. Fetch RAG context via `web_search` (cached for 30 minutes)
4. Build enhanced system prompt with search context
5. Call LLM via `z-ai-web-dev-sdk` (streaming or non-streaming)
6. Parse structured JSON response (`text` + `emotion`)
7. Update in-memory session (max 20 messages)
8. Persist to database (non-blocking)
9. Return response

---

### `POST /api/tts`

Text-to-speech endpoint for generating audio from the bee's responses.

**Request Body:**

```typescript
{
  text: string;      // Required, the text to speak
  voice?: string;    // Optional, default "tongtong"
  speed?: number;    // Optional, default 1.0
}
```

**Success Response (200):**

```typescript
{
  audioAvailable: true;
  audio: string;     // Base64-encoded WAV audio
  format: "wav";
  text: string;      // Sanitized text
}
```

**Fallback Response (200):**

```typescript
{
  audioAvailable: false;
  text: string;
  message?: string;  // Reason for unavailability
}
```

**Processing:**

1. Sanitize text: remove markdown, emojis, headers, links, code blocks, list markers
2. Truncate to 500 characters maximum (prevents long generation times)
3. Generate WAV audio via `z-ai-web-dev-sdk`
4. Return base64-encoded audio data

---

### `POST /api/asr`

Speech-to-text fallback for browsers that don't support Web Speech API.

**Request Body:** `FormData` with `audio` file field

**Success Response (200):**

```typescript
{
  text: string;  // Transcribed text
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 400 | Missing audio file |
| 500 | Transcription failure |

---

### `POST /api/knowledge`

Web search endpoint for fetching research context.

**Request Body:**

```typescript
{
  query: string;    // Required, 1-500 chars
  num?: number;     // Optional, max 10 results (default 5)
}
```

**Success Response (200):**

```typescript
{
  query: string;
  results: Array<{
    title: string;
    url: string;
    snippet: string;
  }>;
  count: number;
}
```

---

### `POST /api/suggestions`

Generates contextual follow-up questions based on the last AI response.

**Request Body:**

```typescript
{
  lastMessage: string;          // Required
  conversationContext?: string; // Optional, last 500 chars
}
```

**Success Response (200):**

```typescript
{
  suggestions: string[];  // Array of 3 follow-up questions
}
```

**Fallback:** Returns hardcoded suggestions on LLM failure.

---

### `GET /api/history`

Retrieve persistent chat history.

**Query Parameters:**

| Parameter | Required | Description |
|-----------|----------|-------------|
| `sessionId` | No | If provided, returns full conversation. Otherwise, returns all sessions. |

**All Sessions Response (200):**

```typescript
{
  sessions: Array<{
    sessionId: string;
    createdAt: string;
    updatedAt: string;
    messageCount: number;
    preview: string;  // First 80 chars of first message
  }>;
}
```

**Single Session Response (200):**

```typescript
{
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    emotion?: string;
    sources?: Array<{ title: string; url: string }>;
    createdAt: string;
  }>;
}
```

---

### `DELETE /api/history`

Delete a chat session and all its messages.

**Query Parameters:**

| Parameter | Required | Description |
|-----------|----------|-------------|
| `sessionId` | Yes | The session to delete |

**Success Response (200):**

```typescript
{
  success: true;
}
```

---

### `POST /api/generate-image`

Generate an AI illustration from a research concept.

**Request Body:**

```typescript
{
  prompt: string;  // Required, the concept to visualize
}
```

**Success Response (200):**

```typescript
{
  image: string;    // Base64-encoded PNG image
  prompt: string;   // Enhanced prompt used for generation
}
```

**The prompt is automatically enhanced with:** "Create a clean, modern, educational infographic-style illustration of: {prompt}"

---

### `POST /api/knowledge-graph`

Generate a research knowledge graph with nodes and edges.

**Request Body:**

```typescript
{
  topic?: string;  // Optional, focuses the graph on a specific topic
}
```

**Success Response (200):**

```typescript
{
  nodes: Array<{
    id: string;                            // kebab-case identifier
    label: string;                         // Display label
    type: "topic" | "method" | "outcome" | "context";
  }>;
  edges: Array<{
    source: string;   // Node ID
    target: string;   // Node ID
    label: string;    // Relationship description
  }>;
}
```

**Fallback:** Returns a predefined 13-node, 14-edge graph on LLM failure.

---

### `POST /api/read-web`

Extract content from a web page.

**Request Body:**

```typescript
{
  url: string;     // Required, the URL to read
  query?: string;  // Optional, search query fallback
}
```

---

## 7. Frontend Components & UI

### Main Page (`src/app/page.tsx`)

The entire UI is a single `'use client'` component. This is the **only page route** in the application. Key sections:

#### Header (Sticky, z-30)
- Logo + "AIRE-Bee" title with animated gradient
- Dark mode toggle (Sun/Moon with circular reveal animation)
- Action buttons: Share, Export, Knowledge Graph, Chat Statistics, Bookmarks, History, About, Reset
- Message count badge with bounce animation

#### 3D Bee Scene Area
- R3F Canvas with animated gradient border ring
- Vignette effect and surface glow
- Scene bottom fade gradient
- Confetti effect (triggers on `happy` state transition)
- Bee flight path SVG animation

#### Conversation View
- Scrollable container with custom scrollbar
- User messages: right-aligned, honey-tinted gradient, slide-in from right
- Assistant messages: left-aligned, glass background, slide-in from left
- Message bubble depth: layered shadows + inner shadow + border accents
- Emotion badges, source pills, timestamp with Clock icon
- Copy-to-clipboard (text and markdown), bookmark, generate image, reactions
- Quick reply suggestion chips (Sparkles icon, shimmer hover)
- Typing/thinking indicator (bouncing honey dots, spinning hexagon, pulsing glow)
- SSE streaming indicator (green-tinged "Responding...")
- Auto-scroll to bottom button (shows when scrolled up)
- Timestamp grouping (pill-shaped dividers for >5 min gaps)
- Search within conversation (highlight matches, match count)

#### Welcome State (when no messages)
- Suggested questions (3 cards)
- Research topic chips (8 topics)
- Research highlights (4 cards with shimmer + glow hover)
- Research publications (3 academic paper cards)
- Word cloud (when 4+ messages exist)
- Animated cycling placeholder text in input

#### Chat Input Bar
- Glass-morphism with animated honey gradient border on focus
- Flower2 bee icon (bounces when focused)
- Text input with character counter
- Voice input button (Mic/MicOff, honey ring pulse)
- Send button with pulse animation
- "Listening..." indicator when voice active

#### Sidebar
- Session history from database
- Each session: preview, date, message count
- Load session / Delete with confirmation
- "New Chat" button (Plus icon)

#### Overlays & Panels
- **Welcome intro overlay**: Honeycomb grid + particles + dramatic bee entrance, auto-dismisses after ~4s
- **About Dr. Zahra panel**: Bottom sheet with profile, research focus, links
- **Knowledge Graph panel**: Full-screen overlay with SVG nodes/edges, color-coded by type
- **Image Generation dialog**: Shows generated image, download button
- **Bookmarks panel**: Slide-in from right, click to scroll to message
- **Chat Statistics panel**: Total messages, emotion breakdown, response length, duration
- **Keyboard shortcuts overlay**: Cmd+K, Cmd+/, Esc

#### Decorative Elements
- `HoneycombParticles` — 20 floating particles
- `FloatingHexagons` — 6 rotating hexagon outlines
- `HoneyDripDecoration` — 5 honey drip animations
- `BeeTrailDots` — SVG dotted trail
- `HoneycombBackground` — CSS honeycomb pattern
- `CursorTrail` — 6 honey dots following cursor (desktop only)
- `ConfettiEffect` — 18 particle burst on happy state
- `PoweredByAIBadge` — Footer badge with glow
- `BeeFactTicker` — Horizontal scrolling bee facts
- Noise texture overlay (CSS feTurbulence)
- Hex spinner loading skeleton

---

## 8. State Management

### Zustand Store (`src/lib/chat-store.ts`)

The central state store for the entire application:

```typescript
interface ChatState {
  // Data
  messages: ChatMessage[];           // All conversation messages
  animationState: AnimationState;    // Current bee animation
  sessionId: string;                 // Unique session ID
  bookmarks: string[];               // Bookmarked message IDs

  // UI State
  isTyping: boolean;                 // AI is generating response
  isSpeaking: boolean;               // TTS audio is playing
  sidebarOpen: boolean;              // History sidebar visibility
  audioEnabled: boolean;             // TTS on/off toggle

  // 3D Avatar State
  mousePosition: { x: number; y: number };  // Normalized cursor position
  mouthOpen: number;                 // 0–1, drives lip sync

  // Actions
  addMessage(message): void;
  setAnimationState(state): void;
  setIsTyping(typing): void;
  setIsSpeaking(speaking): void;
  setMousePosition(pos): void;
  setMouthOpen(open): void;
  setSidebarOpen(open): void;
  setAudioEnabled(enabled): void;
  toggleBookmark(messageId): void;
  clearMessages(): void;             // Also resets sessionId and bookmarks
}
```

### Message Type

```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  emotion?: string;
  timestamp: Date;
  audioUrl?: string;
  sources?: SourceLink[];
}
```

### Additional Frontend State (in page.tsx)

Managed locally with `useState`:

| State | Type | Purpose |
|-------|------|---------|
| `inputValue` | `string` | Current input text |
| `inputFocused` | `boolean` | Whether input has focus |
| `mounted` | `boolean` | Client-side hydration flag |
| `showIntro` | `boolean` | Welcome overlay visibility |
| `showAbout` | `boolean` | About panel visibility |
| `showShortcuts` | `boolean` | Keyboard shortcuts visibility |
| `showBookmarks` | `boolean` | Bookmarks panel visibility |
| `showKnowledgeGraph` | `boolean` | Knowledge graph visibility |
| `showImageDialog` | `boolean` | Image generation dialog |
| `showStats` | `boolean` | Chat statistics panel |
| `showSearch` | `boolean` | Conversation search |
| `searchQuery` | `string` | Search term |
| `suggestions` | `string[]` | Quick reply suggestions |
| `suggestionsLoading` | `boolean` | Suggestions loading state |
| `generatedImage` | `string \| null` | Generated image base64 |
| `generatingImageMsgId` | `string \| null` | Which message is generating image |
| `knowledgeGraphData` | `{ nodes, edges } \| null` | Knowledge graph data |
| `knowledgeGraphLoading` | `boolean` | Graph loading state |
| `isStreamingSSE` | `boolean` | Whether SSE streaming is active |
| `confettiKey` | `number` | Re-trigger confetti animation |
| `placeholderIndex` | `number` | Cycling placeholder text index |
| `searchResults` | ... | Conversation search matches |

---

## 9. Database Schema

### Prisma Schema (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model ChatSession {
  id        String        @id @default(cuid())
  sessionId String        @unique
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
  messages  ChatMessage[]
}

model ChatMessage {
  id        String   @id @default(cuid())
  sessionId String
  role      String   // "user" or "assistant"
  content   String
  emotion   String?  // "happy", "serious", "thinking", "idle"
  sources   String?  // JSON string of sources
  createdAt DateTime @default(now())
  session   ChatSession @relation(fields: [sessionId], references: [sessionId], onDelete: Cascade)

  @@index([sessionId])
}
```

### Database Access (`src/lib/db.ts`)

Uses the singleton pattern to prevent multiple Prisma client instances in development:

```typescript
export const db = globalForPrisma.prisma ?? new PrismaClient({ log: ['query'] })
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
```

### Database Commands

| Command | Purpose |
|---------|---------|
| `bun run db:push` | Push schema changes to database |
| `bun run db:generate` | Generate Prisma client |
| `bun run db:migrate` | Run migrations |
| `bun run db:reset` | Reset database |

---

## 10. AI & SDK Integration

### ZAI SDK Singleton (`src/lib/zai.ts`)

The `z-ai-web-dev-sdk` is initialized once and cached as a singleton:

```typescript
let zaiInstance: InstanceType<typeof ZAI> | null = null;
let zaiPromise: Promise<InstanceType<typeof ZAI>> | null = null;

export async function getZAI(): Promise<InstanceType<typeof ZAI>> {
  if (zaiInstance) return zaiInstance;
  if (zaiPromise) return zaiPromise;
  zaiPromise = ZAI.create().then(instance => { zaiInstance = instance; return instance; });
  return zaiPromise;
}
```

### System Prompt

The AIRE-Bee system prompt defines the persona, knowledge context, response format, and emotion rules:

- **Response format**: Must return valid JSON: `{ "text": "...", "emotion": "happy|serious|thinking|idle" }`
- **Text formatting**: Markdown with bold, lists, headings, blockquotes, code
- **Emotion rules**: happy=positive, serious=sensitive topics, thinking=complex concepts, idle=general
- **Knowledge context**: Dr. Zahra's research areas, websites (fatimazahra.org, airelab.online)
- **Constraint**: Never break character, redirect off-topic queries

### SDK Capabilities Used

| Capability | SDK Method | API Route | Purpose |
|------------|-----------|-----------|---------|
| **Chat Completions** | `zai.chat.completions.create()` | `/api/chat` | Generate AI responses |
| **Chat Streaming** | `zai.chat.completions.create({ stream: true })` | `/api/chat` | SSE token streaming |
| **Web Search** | `zai.functions.invoke('web_search')` | `/api/knowledge`, `/api/chat` | RAG context enrichment |
| **Text-to-Speech** | `zai.audio.tts.create()` | `/api/tts` | Generate spoken audio |
| **Speech Recognition** | `zai.audio.asr.create()` | `/api/asr` | Transcribe audio files |
| **Image Generation** | `zai.images.generations.create()` | `/api/generate-image` | Create research illustrations |
| **Page Reader** | `zai.functions.invoke('page_reader')` | `/api/read-web` | Extract web page content |

### RAG (Retrieval-Augmented Generation)

The chat endpoint enriches LLM responses with real-time web search:

1. User message is used as search query (prefixed with "Dr. Fatima Zahra AIRELab")
2. Top 5 results are fetched via `web_search`
3. Results are formatted and appended to the system prompt
4. Search context is cached for 30 minutes per query
5. Sources are extracted and returned with the response

### Search Cache

```typescript
const searchCache = new Map<string, { data: string; timestamp: number }>();
const SEARCH_CACHE_TTL = 30 * 60 * 1000; // 30 minutes
```

### Session Store

In-memory conversation history with automatic trimming:

```typescript
const sessionStore = new Map<string, Array<{ role: string; content: string }>>();
const MAX_MESSAGES_PER_SESSION = 20;
```

---

## 11. Styling & Animations

### Design System

| Aspect | Light Mode | Dark Mode |
|--------|-----------|-----------|
| **Primary Color** | Honey Amber (#FFB800) | Honey Amber (#FFB800) |
| **Background** | Warm white/cream | Dark purple (#0f0d1a) |
| **Glass Effect** | rgba(255,255,255,0.7) + blur | rgba(20,20,40,0.7) + blur |
| **Text** | Dark (#1a1a2e) | Light (#f0e6d3) |
| **Accent Gradient** | Lavender → Honey | Dark Purple → Dark Amber |
| **Scrollbar** | Honey-tinted | Dark honey-tinted |

### CSS Animations (50+)

Keyframe animations defined in `globals.css`:

| Animation | Class | Purpose |
|-----------|-------|---------|
| `bee-float` | `.bee-float` | Gentle floating for bee |
| `bee-pulse` | `.bee-pulse` | Pulsing glow effect |
| `honeycomb-grid-cell` | `.honeycomb-grid-cell` | Staggered fade-in for welcome |
| `honey-particle-float` | `.honey-particle-float` | Rising honey particles |
| `welcome-bee-entrance` | — | Dramatic bee icon entrance |
| `welcome-glow-pulse` | `.welcome-glow-pulse` | Pulsing glow around bee icon |
| `confetti-particle` | `.confetti-particle` | Celebration burst |
| `cursor-trail-dot` | `.cursor-trail-dot` | Cursor honey trail |
| `honey-bounce` | `.honey-dot` | Typing indicator dots |
| `hex-spin-slow` | `.hex-spin-slow` | Spinning hexagon (thinking) |
| `thinking-glow` | `.thinking-glow` | Pulsing glow (thinking) |
| `timestamp-fade` | `.timestamp-fade-in` | Timestamp entrance |
| `chip-shimmer` | `.chip-shimmer-hover` | Chip hover shimmer |
| `chip-border-glow` | `.chip-hover-glow` | Chip bottom border glow |
| `msg-pop-shadow` | `.msg-enter-shadow` | Message pop shadow |
| `msg-flash-right` | `.msg-border-flash-right` | User message border flash |
| `msg-flash-left` | `.msg-border-flash-left` | Assistant message border flash |
| `gradient-text` | `.gradient-text-animate` | Animated gradient text |
| `border-glow` | `.border-glow-animate` | Animated input border |
| `ring-glow` | `.animated-ring::before` | Scene border conic gradient |
| `honey-drip` | — | Honey drip decoration |
| `hex-float` | `.hex-float` | Floating hexagons |
| `sparkle-burst` | `.sparkle-burst` | Happy state sparkles |
| `bee-trail` | `.bee-trail-dot` | Bee trail decoration |
| `status-ring` | — | Pulsing status dot ring |
| `bee-type-bounce` | `.bee-type-bounce` | Bee typing indicator |
| `bounce-count` | — | Message count bounce |
| `ai-badge-glow` | — | AI badge subtle glow |
| `bee-wave-anim` | — | Welcome wave animation |
| `research-card-shimmer` | — | Card hover shimmer |
| `input-glow-rotate` | `.input-focused-wrapper::before` | Input focus gradient border |
| `bee-input-bounce` | `.bee-input-bounce` | Input bee icon bounce |
| `dark-reveal` | `.dark-reveal-animate` | Dark mode circular reveal |
| `scene-vignette` | `.scene-vignette` | Vignette around 3D scene |
| `noise-texture` | `.noise-texture` | CSS noise overlay |
| `loading-ellipsis` | `.loading-ellipsis` | Loading text animation |
| `loading-progress` | `.loading-progress` | Progress bar fill |

### CSS Classes (Key)

| Class | Purpose |
|-------|---------|
| `.glass` | Glassmorphism container (light/dark variants) |
| `.glass-honey` | Honey-tinted glass container |
| `.glass-hover` | Honey border on hover |
| `.warm-gradient-soft` | Warm page background gradient |
| `.honeycomb-bg` | Honeycomb pattern overlay |
| `.custom-scrollbar` | Themed scrollbar |
| `.msg-depth-assistant` | Layered shadows for assistant messages |
| `.msg-depth-user` | Layered shadows for user messages |
| `.msg-wave-user` | Organic clip-path for user bubbles |
| `.msg-wave-assistant` | Organic clip-path for assistant bubbles |
| `.research-card-enhanced` | Lift + shadow on hover |
| `.research-card-explore` | "Explore →" text slide-in |
| `.scene-bottom-fade` | Gradient fade at bottom of 3D scene |
| `.conversation-header` | Glass container with honey border |
| `.conversation-scroll-fade` | Top fade when scrolled down |
| `.input-honey-glow-outer` | Golden glow around focused input |
| `.dm-transition` | Smooth dark mode transition class |

---

## 12. Accessibility

### Implemented Accessibility Features

| Feature | Implementation |
|---------|---------------|
| **aria-labels** | All icon-only buttons have descriptive labels |
| **Skip-to-content** | Skip link at top of page |
| **ARIA live regions** | New messages announced to screen readers |
| **role="log"** | On conversation container |
| **Keyboard navigation** | Tab order, focus management |
| **Focus-visible outlines** | Honey-themed focus rings |
| **Semantic HTML** | `<main>`, `<header>`, `<nav>`, `<section>`, `<article>` |
| **Alt text** | Descriptive alt for all images |
| **sr-only** | Screen reader content where needed |
| **Reduce motion toggle** | EyeOff/Eye icon to disable animations |
| **Keyboard shortcuts** | Cmd+K (focus input), Cmd+/ (shortcuts), Esc (close panels) |

---

## 13. Environment & Deployment

### Runtime Requirements

- **Node.js**: 18+ (via Bun runtime)
- **Python**: Not required (replaced by Next.js API routes)
- **Database**: PostgreSQL for production deployments, SQLite only for local legacy use
- **AI SDK**: OpenAI for LLM chat/summaries/graph generation; `z-ai-web-dev-sdk` remains for web search, TTS, ASR, and image generation

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require` |
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `OPENAI_MODEL` | OpenAI model to use | `gpt-4o-mini` |
| `ALLOWED_DEV_ORIGINS` | Extra dev origins for HMR | `http://192.168.1.10:3000` |

> Note: The `z-ai-web-dev-sdk` still handles web search/TTS/ASR/image generation internally. OpenAI now powers the LLM chat endpoints.

### Development Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start development server on port 3000 |
| `npm run lint` | Run ESLint checks |
| `npm run db:push` | Push Prisma schema to database |
| `npm run db:generate` | Generate Prisma client |

### Gateway Configuration

The application uses **Caddy** as a reverse proxy (configured in `Caddyfile`):

- Default route: Proxies to `localhost:3000` (Next.js)
- Cross-port routing: Use `?XTransformPort={port}` query parameter
- External access via the sandbox domain

### Build & Production

| Command | Purpose |
|---------|---------|
| `npm run build` | Build for production |
| `npm start` | Start production server |

> **Important**: The development server must always use port 3000.

---

## 14. Known Issues & Limitations

### Current Issues

| Issue | Severity | Workaround |
|-------|----------|------------|
| TTS slow for long responses (>5s) | Medium | Text truncated to 500 chars for TTS |
| Voice input only works in Chrome/Edge | Low | Backend ASR route available as fallback |
| THREE.Clock deprecation warning | Low | Internal to R3F, not actionable without upgrade |
| Hydration mismatch warning in console | Low | Suppressed with `suppressHydrationWarning` + client-only rendering |
| SSE streaming may show raw JSON briefly | Low | Fixed by using `data.text` from `done` event |

### Technical Debt

| Item | Description |
|------|-------------|
| `page.tsx` is very large | The main page component contains all UI logic (~2500+ lines). Could be refactored into separate components. |
| In-memory session store | `sessionStore` Map is lost on server restart. Prisma DB serves as backup. |
| No rate limiting | API endpoints have no rate limiting or authentication. |
| No error boundaries | React error boundaries not implemented for graceful error handling. |

---

## 15. Development Guide

### Adding a New API Endpoint

1. Create `/src/app/api/{endpoint}/route.ts`
2. Import `getZAI` from `@/lib/zai` for AI capabilities
3. Import `db` from `@/lib/db` for database access
4. Export `GET`, `POST`, `PUT`, or `DELETE` functions
5. Use `NextRequest` and `NextResponse` from `next/server`
6. Return proper error responses (400, 500) with descriptive messages

### Adding a New Bee Animation State

1. Add the new state to the `AnimationState` type in `BeeAvatar.tsx`
2. Add animation parameters in `getAnimParams()` function
3. Update `chat-store.ts` `AnimationState` type
4. Update the emotion-to-animation mapping in `page.tsx`

### Adding a New UI Feature

1. Add state variables in `page.tsx` (local `useState`)
2. Add UI elements in the appropriate section
3. Add CSS classes/animations in `globals.css`
4. Ensure dark mode variants exist
5. Add aria-labels for accessibility
6. Add keyboard shortcuts if applicable

### Code Style Requirements

- **TypeScript** throughout with strict typing
- **ES6+** import/export syntax
- **shadcn/ui** components preferred over custom implementations
- `'use client'` and `'use server'` directives for React Server Components
- **Prisma** schema primitive types cannot be lists
- **Zero emojis** in code (use text/icons instead)
- All ref-based animation values inside `useFrame` hooks
- Use `seededRandom()` instead of `Math.random()` to avoid hydration mismatches
- Use `useSyncExternalStore` for hydration-safe client-only state

### Running Lint Checks

```bash
bun run lint
```

All code must pass ESLint with zero errors before committing.

---

## 16. Future Roadmap

### High Priority

- [ ] Refactor `page.tsx` into smaller, composable components
- [ ] Add conversation search/filter within bookmarks
- [ ] Add real-time collaborative features via WebSocket
- [ ] Add multi-language support for international accessibility

### Medium Priority

- [ ] Migrate THREE.Clock to THREE.Timer (when R3F supports it)
- [ ] Add research paper PDF upload and analysis
- [ ] Add conversation branching (explore different tangents)
- [ ] Implement proper error boundaries
- [ ] Add API rate limiting and authentication

### Low Priority

- [ ] Add more research data sources for richer RAG responses
- [ ] Add PWA support for offline access
- [ ] Add accessibility testing automation
- [ ] Performance optimization for low-end devices
- [ ] Add end-to-end tests

---

## Appendix A: Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+K` / `Ctrl+K` | Focus chat input |
| `Cmd+/` / `Ctrl+/` | Show keyboard shortcuts |
| `Escape` | Close any open panel/overlay |
| `Enter` | Send message (when input focused) |

## Appendix B: Emotion Color Map

| Emotion | Color | CSS Variable |
|---------|-------|-------------|
| happy | Amber (#f59e0b) | `text-amber-500` |
| thinking | Violet (#8b5cf6) | `text-violet-500` |
| serious | Slate (#64748b) | `text-slate-500` |
| idle | Honey (#FFB800) | Custom |

## Appendix C: Research Topics

The 8 pre-configured research topic chips:

1. Algorithmic Bias
2. Child Psychology
3. AI in Education
4. Social Justice
5. Equity & Inclusion
6. Culturally Responsive
7. Research Methods
8. Innovation

## Appendix D: Knowledge Graph Node Types

| Type | Color | Description | Layout Position |
|------|-------|-------------|-----------------|
| topic | Amber | Core research topics | Inner circle |
| method | Violet | Research methodologies | Middle circle |
| outcome | Emerald | Research outcomes | Outer circle |
| context | Sky | Broader context areas | Outermost circle |

---

*This documentation is auto-generated from the project codebase and worklog. For the latest development updates, see `/home/z/my-project/worklog.md`.*
