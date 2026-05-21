# Project Context - Aaron-Real-Estate

Last Updated: 2026-04-16
Owner: Core engineering team

This document is the single source of truth for architecture, current status, and operating practices.
Update this file at the end of every completed feature, bug fix, or significant refactor.

## 1. Repository Overview

Monorepo with three active application areas:

1. backend-ai (Python, FastAPI)
- Scraping and OCR-heavy workflows.
- Modules: auth, user, scrapper_tool, parcel_manager, ocr_manager, airtable, regrid.

2. backend-core (TypeScript, NestJS, TypeORM)
- Main service API with domain modules.
- Modules include: property, client, auth, openai-manager, mail, media, regrid, precisely, property-report, property-swot, and more.

3. frontend (TypeScript, React, Vite)
- User-facing application.
- Organized with app, modules, pages, shared, components, hooks, contexts.

## 2. Current Tech Stack

- backend-ai: FastAPI, custom middleware, Python service modules.
- backend-core: NestJS 11, TypeORM 0.3, Swagger, Jest, ESLint, Prettier.
- frontend: React 19, Vite 7, TypeScript 5, TanStack Query, React Router, React Hook Form + Zod.

## 3. Known Project Commands

### backend-core
- npm run start:dev: Start local server with watch.
- npm run build: Build production artifacts.
- npm run test: Run unit tests.
- npm run test:e2e: Run e2e tests.
- npm run lint: Run eslint with autofix.
- npm run migration:generate: Generate TypeORM migration.
- npm run migration:run: Apply migrations.

### frontend
- npm run dev: Run Vite dev server.
- npm run build: Build frontend.
- npm run type-check: Run TypeScript checks.
- npm run lint: Lint TypeScript/TSX files.

### backend-ai
- uvicorn main:app --reload: Run FastAPI app locally.

## 4. Architecture Notes

- backend-ai and backend-core are separate backends with different responsibilities.
- New data extraction/scraper behavior should remain in backend-ai unless explicitly migrated.
- Domain APIs and orchestrated business workflows belong in backend-core modules.
- frontend consumes backend APIs and should avoid backend-specific logic duplication.

## 5. Delivery Workflow Contract

Every non-trivial task must:
- Use templates/TASK_TEMPLATE.md.
- Pass role stages defined in workflows/development-workflow.md.
- Include implementation, architecture review, completeness review, and QA evidence.
- Update this CONTEXT.md and TRANSITION_PLAN.md before final handoff.

## 6. Documentation Update Protocol

After each feature/bug task completion, update the following sections:
- Recent Changes: one entry with date, task ID, summary, and impacted apps.
- Decision Log: only if a new technical decision or tradeoff occurred.
- Open Risks: update status/resolution for any affected risk.

If there is no change for a section, explicitly note no change in the task file.

## 7. Recent Changes

- 2026-04-21: TASK-CK-001 — CopilotKit self-hosted integration. Scoped popup chat on Property Detail page using NestJS runtime URL. HITL via `renderAndWaitForResponse` approval cards. `useCopilotReadable` context (property, conflicts, comparables, SWOT). 10 actions (5 HITL, 5 navigational). Impacted: backend-core (copilot module refactor, cached adapter/runtime), frontend (new `modules/copilot/` module + `PropertyDetailPage` wrap + env var update).
- 2026-04-16: Agent-assistant system refreshed from old project references to Aaron-Real-Estate structure, commands, and workflows. Impacted: backend-ai, backend-core, frontend.

## 8. Decision Log

- 2026-04-21: Self-hosted CopilotKit runtime over cloud API key approach. OpenAI key stays server-side in NestJS. Route-scoped `<CopilotKit>` provider (not global) for performance and UX isolation — only loads on Property Detail page.
- 2026-04-16: Keep this context as a living operational document and require updates at task closeout to prevent stale onboarding.

## 9. Open Risks

- Cross-backend ownership boundaries can become unclear. Mitigation: every task must explicitly state whether logic belongs in backend-ai or backend-core.
- Task docs can drift from code state. Mitigation: context-update checklist is mandatory in task template and QA stage.
