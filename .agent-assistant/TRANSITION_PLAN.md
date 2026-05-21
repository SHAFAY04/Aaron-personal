# Transition Plan - Living Roadmap and Bug Continuity

Last Updated: 2026-04-16

Purpose:
- Track active modernization work.
- Keep bug status visible until closure.
- Preserve implementation techniques and rollout decisions.

## 1. Operating Model

This file is updated whenever any of these happen:
- New feature approved.
- Bug reported.
- Bug fixed and verified.
- Priority changed.
- A technique/approach changes implementation direction.

## 2. Active Workstreams

### Workstream A: Data Acquisition and Scraping Reliability
- Areas: backend-ai/modules/scrapper_tool, backend-ai/modules/parcel_manager.
- Focus: extraction accuracy, parser resilience, county-specific edge cases.
- Current Status: Active.

### Workstream B: Core API Domain Expansion
- Areas: backend-core/src/modules.
- Focus: stable API contracts, module boundaries, migration safety.
- Current Status: Active.

### Workstream C: Frontend Feature Delivery and UX Stability
- Areas: frontend/src/modules, frontend/src/pages, frontend/src/components.
- Focus: robust API integration, type safety, consistent user flows.
- Current Status: Active.

#### CopilotKit Integration (TASK-CK-001) — Complete
- Self-hosted NestJS runtime (`/copilot/copilotkit`) with cached `OpenAIAdapter` + `CopilotRuntime`.
- Route-scoped `<CopilotKit runtimeUrl>` provider — only mounts on Property Detail page.
- `useCopilotReadable`: 6 live context slices (property summary, sections, conflicts, comparables, SWOT, active tab).
- `useCopilotAction`: 10 actions — 5 HITL (field update, add field, save, SWOT gen, regen details) + 5 navigational.
- HITL via `renderAndWaitForResponse` with `CopilotApprovalCard` inline approve/reject UI.
- Frontend env: `VITE_COPILOTKIT_RUNTIME_URL` replaces former cloud key approach.

## 3. Bug Intake and Closure Protocol

1. Add bug under Open Bug Queue with ID and severity.
2. Link bug to a task file.
3. Record root cause and fix strategy during implementation.
4. Move to Resolved Bugs only after QA verification.
5. Add regression test note (or explain why not feasible).

Severity levels:
- P0: Production blocker/security issue.
- P1: High-impact broken behavior.
- P2: Medium functional issue.
- P3: Minor issue or polish.

## 4. Open Bug Queue

- None recorded in this file yet for the current cycle.

## 5. Resolved Bugs

- None recorded yet.

## 6. Technique Log (What We Use and Why)

- Structured module-first design in backend-core for maintainability.
- FastAPI routers/services in backend-ai for scraper and OCR workloads.
- Type-safe frontend forms and API contracts to reduce runtime errors.
- Mandatory staged review flow to reduce regressions.

## 7. Next Planning Cadence

- Update weekly for roadmap reprioritization.
- Update immediately on any new P0/P1 bug.
- Update at feature completion to preserve implementation strategy and rollout notes.
