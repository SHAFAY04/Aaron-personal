# Quick Start

Last Updated: 2026-04-16

## For Product Owner / Team Lead

1. Copy templates/TASK_TEMPLATE.md into tasks/TASK-XXX-short-name.md.
2. Fill requirements and acceptance criteria.
3. Mark task type: feature, bug, refactor, or chore.
4. Assign to implementer (developer or AI agent).

## For Developers / AI Agents

1. Read CONTEXT.md first.
2. Read applicable rules in rules/.
3. Execute stages in order:
   - Senior Software Engineer
   - Architecture Engineer
   - Team Lead
   - QA Engineer
4. Update the task file at each stage.
5. Before closing task, update:
   - CONTEXT.md (Recent Changes + Decision Log if needed)
   - TRANSITION_PLAN.md (if roadmap/risk/bugs changed)

## Core Commands

### backend-core (NestJS)
- npm run start:dev
- npm run build
- npm run test
- npm run test:e2e
- npm run lint
- npm run migration:generate
- npm run migration:run
- npm run migration:revert

Migration rulebook:
- Always use migration npm scripts for generate/run/revert.
- Do not manually create migration files.

### backend-ai (FastAPI)
- uvicorn main:app --reload

### frontend (Vite React)
- npm run dev
- npm run build
- npm run type-check
- npm run lint

## Required Closeout Checklist

- Task status set to Complete.
- Verification evidence added (commands + result summary).
- Files changed listed.
- CONTEXT.md updated.
- TRANSITION_PLAN.md updated if feature/bug status changed.
