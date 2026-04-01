# Nexus

Nexus is a unified, cross-domain recommendation web app designed for hackathon and real-world demo use.

It brings music, podcasts, videos, movies, and news into a single personalized feed powered by LangChain + Gemini, while keeping state local-only (no auth, no database).

## Problem It Solves

Users consume content across disconnected platforms. Nexus solves this by:

1. Understanding user interests across domains.
2. Generating one unified recommendation feed.
3. Adapting recommendations using interactions (likes, saves, mood).
4. Keeping experience lightweight and runnable locally.

## Current Feature Set

1. Multi-domain recommendation feed:
   1. Music
   2. Podcasts
   3. Videos
   4. Movies
   5. News
2. Onboarding flow to collect domains, topics, and mood.
3. "Why this?" explanation endpoint for each item.
4. Dynamic taste DNA tag updates from liked content.
5. Local-first persistence using browser localStorage.
6. No login, no server-side user DB.

## Tech Stack

### Frontend

1. React 18
2. Vite
3. Tailwind (CDN)
4. React Router
5. localStorage for user profile and interaction state

### Backend

1. Node.js
2. Express
3. LangChain JS v0.3
4. Gemini via @langchain/google-genai
5. External content APIs

## High-Level Architecture

```mermaid
flowchart LR
  U[User] --> FE[React Client]
  FE -->|POST /api/recommend/feed| BE[Express API]
  FE -->|POST /api/recommend/explain| BE
  FE -->|POST /api/recommend/update-dna| BE
  FE -->|GET /api/content/search| BE

  BE --> AG[LangChain Recommend Agent]
  BE --> RC[Ranking Chain]
  BE --> EC[Explanation Chain]
  BE --> DC[DNA Chain]

  AG --> T1[Music Tool - Glass.fm]
  AG --> T2[Podcast Tool - iTunes]
  AG --> T3[Video Tool - YouTube Data API]
  AG --> T4[Movie Tool - TMDB]
  AG --> T5[News Tool - GNews]

  T1 --> EXT1[Music API]
  T2 --> EXT2[iTunes API]
  T3 --> EXT3[YouTube API]
  T4 --> EXT4[TMDB API]
  T5 --> EXT5[GNews API]

  FE --> LS[localStorage]
  LS --> FE
```

## Folder Structure

```text
nexus/
  README.md
  server/
    .env
    index.js
    routes/
      content.js
      recommend.js
    services/
      llmSetup.js
      contentTools.js
      recommendAgent.js
      rankingChain.js
      explanationChain.js
      dnaChain.js
  client/
    index.html
    src/
      App.jsx
      main.jsx
      pages/
      components/
      utils/
```

## Backend Design and Implementation

### 1) Route Layer

1. content route: search endpoint for selected domains.
2. recommend route:
   1. feed generation
   2. recommendation explanation
   3. DNA tag updates

Routes and response shapes are stable so frontend works without contract changes.

### 2) LangChain Services

1. llmSetup.js
   1. shared Gemini model instances
   2. separate lower-temperature model for structured JSON tasks
2. contentTools.js
   1. one tool per domain
   2. normalized output shape across APIs
3. recommendAgent.js
   1. tool-calling agent
   2. strict single-search-per-domain guardrail for rate limiting
4. rankingChain.js
   1. scores and reranks candidate items
   2. serendipity support
   3. fallback ranking path on LLM/API failure
5. explanationChain.js
   1. one-line recommendation explanation generation
6. dnaChain.js
   1. extracts user interest tags from likes

### 3) Normalized Content Schema

Each item returned from tools is normalized to:

1. id
2. type
3. title
4. description
5. thumbnail
6. url
7. source
8. tags
9. serendipity
10. reason

### 4) Reliability and Fallback Strategy

1. Every external API call is wrapped in try/catch.
2. If an LLM step fails, fallback logic keeps route responses valid.
3. Agent has strict iteration cap to avoid excessive calls.
4. Missing keys return graceful empty or mock paths depending on domain logic.

## Frontend Design and Implementation

### 1) User Flow

1. Onboarding:
   1. choose domains
   2. choose topics
   3. choose current mood
2. Feed:
   1. fetch recommendations
   2. filter by domain
   3. like, save, skip
   4. explain recommendation
3. Profile:
   1. view content DNA tags
   2. see consumption mix
   3. see liked/saved history

### 2) State Model

Stored in localStorage profile object:

1. onboarded
2. domains
3. topics
4. mood
5. tags
6. history
7. saved

No backend persistence is used for user state.

### 3) UX Notes

1. Mobile-first responsive grid.
2. Fast initial render with skeleton loaders.
3. Domain tabs + mood selector for controllable personalization.
4. "Why this?" on-demand to avoid heavy initial calls.

## API Contracts

### GET /api/content/search

Query params:

1. q
2. domains (comma-separated)

Response:

```json
{
  "items": [],
  "total": 0
}
```

### POST /api/recommend/feed

Body:

```json
{
  "userTags": [],
  "mood": "curious",
  "domains": ["video", "music", "podcast", "movie", "news"]
}
```

Response:

```json
{
  "items": []
}
```

### POST /api/recommend/explain

Body:

```json
{
  "userTags": [],
  "title": "",
  "type": "content"
}
```

Response:

```json
{
  "explanation": "..."
}
```

### POST /api/recommend/update-dna

Body:

```json
{
  "likedItems": [],
  "likedTitles": []
}
```

Response:

```json
{
  "tags": []
}
```

## Environment Variables

Create/edit server env file at server/.env.

```env
GEMINI_API_KEY=your_gemini_key
TMDB_KEY=your_tmdb_key
GNEWS_KEY=your_gnews_key
YOUTUBE_KEY=your_youtube_key
GLASSFM_KEY=your_glassfm_key
PORT=5000
```

Optional:

```env
GEMINI_MODEL=gemini-1.5-flash
```

## How to Run (Step by Step)

### Prerequisites

1. Node.js 18+ recommended
2. npm

### 1) Install server dependencies

```bash
cd server
npm install
```

### 2) Install client dependencies

```bash
cd ../client
npm install
```

### 3) Run backend

```bash
cd ../server
node index.js
```

### 4) Run frontend

Open a second terminal:

```bash
cd client
npm run dev
```

### 5) Open app

Go to:

```text
http://localhost:5173
```

## Recommendation Lifecycle

1. User opens feed.
2. Frontend sends userTags + mood + domains.
3. Agent selects domain tools and fetches candidates.
4. Ranking chain scores items against user interests.
5. Feed is returned to frontend.
6. User likes content.
7. update-dna endpoint extracts/refreshes interest tags.
8. Future feed calls become more personalized.

## Rate Limiting Strategy

1. Strict one-search-per-domain behavior in agent prompt and execution policy.
2. Bounded agent iterations.
3. Fallback direct-fetch path to prevent total failure under quota/API errors.

## Troubleshooting

### Server fails to start (EADDRINUSE)

1. Port already in use.
2. Change PORT in server/.env.
3. Restart server.

### Music results empty

1. Ensure GLASSFM_KEY is valid.
2. If Glass.fm rejects request, fallback source path is used.
3. Check server logs for music tool errors.

### Video results always unrelated

1. Reset local profile from UI (old tags can bias results).
2. Re-onboard with new topics.
3. Confirm domains include video in profile.

### Slow or weak personalization

1. Gemini quota may be limited.
2. Check GEMINI_API_KEY validity and quota.
3. Ranking/explanation may use fallback mode under quota failures.

## Security Notes

1. Never commit real API keys.
2. Rotate keys if exposed.
3. Keep .env local-only.

## Hackathon Demo Script

1. Show onboarding with custom interests.
2. Open server terminal and show live agent/tool logs.
3. Show mixed-domain feed in one interface.
4. Click "Why this?" on 2-3 cards.
5. Like a few items and refresh feed.
6. Open profile to show evolving DNA tags and consumption mix.

## Future Enhancements

1. True per-user backend persistence.
2. Better retrieval memory and long-term taste modeling.
3. Feedback loops with explicit negative signals.
4. Batch caching for API cost control.
5. AB tests for ranking strategy.
