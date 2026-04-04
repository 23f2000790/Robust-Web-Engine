# CompetitorScope — Workspace

## Overview

CompetitorScope is a competitive intelligence SaaS tool. Users paste their URL and up to 4 competitor URLs; the system scrapes each website, detects tech stacks, extracts pricing/features/messaging/SEO data, then uses Gemini via aipipe.org to generate SWOT analysis, battle cards, and a competitive brief. Output is displayed in a full dashboard with 8 tabs.

pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild
- **Frontend**: React + Vite + Tailwind CSS v4
- **Routing**: Wouter
- **State**: TanStack Query v5
- **AI**: Gemini 2.0 Flash Lite via aipipe.org (OpenRouter-compatible endpoint)

## Artifacts

| Artifact | Kind | Path | Dir |
|---|---|---|---|
| CompetitorScope | web | `/` | `artifacts/competitor-scope` |
| API Server | api | port 8080 | `artifacts/api-server` |

## Environment Secrets Required

- `AIPIPE_TOKEN` — aipipe.org token for Gemini AI calls (SWOT, battle cards, brief)
- `SESSION_SECRET` — Express session secret

## Key Files

### Backend (`artifacts/api-server/src/`)
- `lib/scraper.ts` — Multi-strategy scraper with UA rotation and redirect following
- `lib/techDetector.ts` — 60+ tech signature detector
- `lib/htmlParser.ts` — HTML content extraction
- `lib/pricingExtractor.ts` — Pricing page/tier extraction
- `lib/aiAnalyzer.ts` — AI calls via aipipe.org (Gemini 2.0 Flash Lite)
- `lib/analysisEngine.ts` — In-memory job orchestration
- `routes/analysis.ts` — REST routes for analyses

### Frontend (`artifacts/competitor-scope/src/`)
- `App.tsx` — Router (Wouter) with 4 routes
- `pages/LandingPage.tsx` — URL input form
- `pages/ProgressPage.tsx` — Step-by-step progress polling
- `pages/DashboardPage.tsx` — 8-tab results dashboard
- `pages/AnalysesListPage.tsx` — Past analyses list

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## AI Integration

Uses aipipe.org as an OpenRouter-compatible proxy to call `google/gemini-2.0-flash-lite-001`. The API endpoint is `https://aipipe.org/openrouter/v1/chat/completions` with `Authorization: Bearer ${AIPIPE_TOKEN}`. The same OpenAI chat completions JSON schema is used — no SDK needed.

Scraping results (features, tech stack, pricing, messaging, SEO) are always present regardless of AI availability. SWOT, battle cards, and competitive brief require the AIPIPE_TOKEN to be set.
