# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Aaron Real Estate Frontend** — An AI-powered commercial real estate intelligence platform that captures, processes, and manages commercial real estate data from multiple sources (county assessor scraping, web data, document extraction). Features AI copilot chat via CopilotKit, property detail management with conflict resolution, comparable property analysis, SWOT generation, and PDF report creation.

**Tech Stack:** React 19 + Vite 7, TypeScript 5.9, Tailwind CSS 4, TanStack React Query 5, React Router DOM 7, CopilotKit, Radix UI, Axios

## Development Commands

```bash
npm run dev          # Start Vite dev server
npm run build        # Production build (vite build)
npm start            # Preview production build (vite preview)
npm run lint         # ESLint check (.ts/.tsx)
npm run type-check   # TypeScript noEmit check
npm run format       # Prettier formatting
```

## Architecture Overview

### Application Type
- **Bundler:** Vite 7 with React plugin (NOT Next.js — ignore any Next.js references in old files)
- **Routing:** React Router DOM 7 (browser router, NOT file-based routing)
- **Deployment:** Static SPA on Vercel (vercel.json rewrites all to /index.html)
- **Authentication:** Cookie-based JWT tokens (js-cookie), client-side route protection
- **State Management:** React Context (auth, chat, property detail) + TanStack React Query (server state)

### Key Architectural Layers

```
┌─────────────────────────────────────────────────┐
│  Pages (src/pages/)                             │
│  Route-level components: Dashboard, Properties, │
│  Reports, Documents, Clients, Maps, Settings    │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│  Components (src/components/)                   │
│  - ui/         → Low-level: Button, Card, Dialog│
│  - common/     → Shared: DataTable, Sidebar,    │
│                  SearchInput, CopilotSidebar     │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│  Modules (src/modules/)                         │
│  Per-feature: api.ts + queries.ts + types.ts    │
│  - auth/           → Login API + mutation       │
│  - property-detail/→ Property CRUD + queries    │
│  - report/         → Report gen/view/download   │
└────────────────────┬────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────┐
│  HTTP Client (src/utils/axios.ts)               │
│  - Bearer token injection from cookies          │
│  - Response interceptor: returns response.data  │
│  - Error interceptor: toast notifications       │
└─────────────────────────────────────────────────┘
```

### Provider Composition (src/App.tsx)

```tsx
<AuthProvider>              // Cookie-based auth check
  <Providers>               // QueryClientProvider + ChatProvider + Toaster
    <ToastContainer />      // react-toastify (primary toast library)
    <CopilotKit>            // AI copilot integration
      <RouterProvider />    // React Router
    </CopilotKit>
  </Providers>
</AuthProvider>
```

### Routing (src/app/router.tsx)

| Route | Page | Auth |
|-------|------|------|
| `/` | DashboardPage | Protected |
| `/login` | LoginPage | Public (redirects if authed) |
| `/signup` | SignupPage | Public (redirects if authed) |
| `/properties` | PropertiesPage | Protected |
| `/properties/:id` | PropertyDetailPage | Protected |
| `/reports` | ReportsPage | Protected |
| `/documents` | DocumentsPage | Protected |
| `/clients` | ClientsPage | Protected |
| `/maps` | MapsPage | Protected |
| `/settings` | SettingsPage | Protected |
| `*` | NotFoundPage | — |

Route protection: `ProtectedRoute` wrapper checks `useAuth()`. `PublicRoute` redirects authenticated users.

## Core Systems

### Authentication Flow

1. **LoginPage** sends credentials to `POST /auth/login`
2. Response contains `accessToken` + `refreshToken` stored in cookies
3. **AuthProvider** checks for `accessToken` cookie on mount
4. **Axios interceptor** attaches Bearer token to every API request
5. Access user state via `useAuth()` hook

**Important:** Token is stored in cookies (`js-cookie`), not localStorage.

**Known limitation:** AuthProvider currently hardcodes user name and does not decode the JWT or validate expiration. See FRONTEND_ISSUES.md for details.

### Property Detail System (most complex page)

The `PropertyDetailPage` is the core feature. It manages:
- **Sections:** Property data organized as grid/table/text sections
- **Conflicts:** Database vs web vs document value conflicts requiring resolution
- **Comparables:** Comparable property selection and report inclusion
- **SWOT:** AI-generated SWOT analysis with manual editing
- **Pending Changes:** Copilot-proposed edits requiring user approval
- **Chain of Title:** Transaction history table

Key hooks in `src/pages/properties/hooks/`:
- `usePropertySections` — property data state and field CRUD
- `useComparableSelection` — comparable selection and report inclusion
- `useSwotAnalysis` — SWOT generation and editing
- `usePendingChanges` — copilot-proposed change management

Copilot integration: `usePropertyCopilotActions` (src/hooks/) registers 25+ CopilotKit actions.

### Report System

**Report Types:** Insight (Free), Pulse ($49), Signal ($99)

**Report Flow:**
1. User opens GenerateReportDialog (address autocomplete via `POST /realestateapi/auto-complete`)
2. Property detail fetched via `POST /realestateapi/property-detail`
3. Report generated via `POST /property/report-gen-v2` (returns PDF blob)
4. Viewed in ReportViewerModal or downloaded

### Modules Pattern (src/modules/)

Each feature module contains:
```
modules/[feature]/
  api.ts       # Raw axios API calls (no React)
  queries.ts   # React Query hooks (useQuery/useMutation wrappers)
  types.ts     # TypeScript interfaces for API payloads/responses
  index.ts     # Barrel exports
```

**When adding new API endpoints:** Follow this structure. Import axios from `@/utils/axios`, not from the npm package.

### CopilotKit Integration

- **Provider:** `<CopilotKit>` wraps the router in App.tsx with cloud API key
- **Sidebar:** `CopilotSidebar` component in `src/components/common/chat-interface/`
- **Actions:** Registered via `useCopilotAction` hooks
- **Readable context:** `useCopilotReadable` exposes property data to the AI
- **Context provider:** `PropertyDetailContext` bridges page state to CopilotSidebar

## Important Patterns & Conventions

### State Management Strategy

| State Type | Solution | Location |
|------------|----------|----------|
| Auth state | React Context | `src/contexts/AuthContext.tsx`, `AuthProvider.tsx` |
| Chat settings | React Context | `src/contexts/ChatContext.tsx` |
| Property detail actions | React Context | `src/contexts/PropertyDetailContext.tsx` |
| Server data | TanStack React Query | `src/modules/*/queries.ts` |
| UI state | Component useState | Individual components |
| Session tokens | Cookies | `js-cookie` library |

### Styling Conventions

- **Framework:** Tailwind CSS 4 with `@tailwindcss/postcss` plugin
- **Class merging:** Use `cn()` from `src/utils/cn.ts` (clsx + tailwind-merge)
- **UI primitives:** Radix UI components with Tailwind styling
- **Icons:** Lucide React (`lucide-react`)
- **Responsive:** Sidebar collapses at ≤768px (DashboardLayout)

### Path Aliases

`@/` maps to `src/` (configured in tsconfig.json and vite.config.ts).
Always import via `@/components/...`, `@/modules/...`, etc. — not relative paths.

## Environment Variables

Required in `.env`:

```bash
VITE_API_URL=https://dev-api.landwisenwa.com    # Backend API base URL
VITE_COPILOTKIT_CLOUD_API_KEY=ck_pub_...        # CopilotKit public key (safe for client)
VITE_MAPILLARY_TOKEN=MLY|...                    # Mapillary street view token
```

**IMPORTANT:** Only `VITE_`-prefixed variables are exposed to the client bundle. Never put secret keys (OpenAI, backend secrets) in `VITE_` variables. Environment config is in `src/lib/env.ts`.

## Key Files to Know

| File | Purpose |
|------|---------|
| `src/App.tsx` | Root component, provider composition |
| `src/app/router.tsx` | All route definitions |
| `src/app/layouts/DashboardLayout.tsx` | Main app layout with sidebar |
| `src/utils/axios.ts` | HTTP client with auth interceptors |
| `src/lib/env.ts` | Environment variable exports |
| `src/lib/helper.ts` | 40+ utility functions (formatting, parsing, mapping) |
| `src/constants/constants.tsx` | Navigation items, column definitions, mock data |
| `src/pages/properties/PropertyDetailPage.tsx` | Most complex page (680+ lines) |
| `src/pages/properties/copilotFunctions.ts` | Property detail copilot utilities |
| `src/pages/properties/buildPropertyPayload.ts` | Constructs save payload from UI state |
| `src/hooks/usePropertyCopilotActions.ts` | 25+ CopilotKit action registrations |
| `vite.config.ts` | Bundler config, path aliases, chunk splitting |

## Common Gotchas

1. **NOT Next.js:** This is a Vite SPA. There is no SSR, no middleware.ts, no API routes. The old CLAUDE.md and some config files reference Next.js — ignore those references.

2. **Toast library:** `react-toastify` is the sole toast library. Use `import { toast } from 'react-toastify'`.

3. **Axios response transform:** The response interceptor returns `response.data` directly. So `api.get('/foo')` returns the payload, not an AxiosResponse wrapper. TypeScript doesn't reflect this — expect `as` casts in callers.

4. **Blob responses:** Report endpoints return blobs. Pass `responseType: 'blob'` and extended timeout in the axios call config (see `src/modules/report/api.ts` for examples).

5. **TypeScript strict is OFF:** `tsconfig.json` has `"strict": false`. Expect implicit `any` types and missing null checks throughout. See FRONTEND_ISSUES.md for the plan to enable strict mode.

6. **Signal pattern for child triggering:** Several parent-to-child communications use incrementing number state as "signals" (e.g., `openCustomFieldDrawerSignal`). This is a known anti-pattern being tracked for refactor.

7. **Mock data in production code:** `handleDocumentUpload` in PropertyDetailPage and `mockDocumentData` in constants.tsx use hardcoded fake data. Document extraction is not yet connected to a real API.

8. **Cookie domain:** When deploying to a new domain, ensure cookie settings match for auth to work.

## Known Issues & Technical Debt

See `FRONTEND_ISSUES.md` in this directory for a comprehensive list of issues, prioritized with recommendations. Key highlights:
- API keys were exposed in .env (keys rotated, .env now gitignored)
- Auth system needs real token validation and refresh logic
- PropertyDetailPage needs decomposition (680+ lines)
- TypeScript strict mode should be enabled incrementally
- Dual toast library needs consolidation
- No error boundaries, no test coverage
