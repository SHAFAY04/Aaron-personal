# Agent Assistant System

Version: 2.0
Last Updated: 2026-04-16
Scope: Aaron-Real-Estate monorepo

## Purpose

This folder defines a shared operating system for developers and AI agents.
It keeps implementation quality high and project status current as new features and bug fixes land.

Primary goals:
- Keep project context accurate for every new contributor.
- Standardize how work moves from implementation to validation.
- Capture decisions, techniques used, and unresolved risks.

## Project Map

- backend-ai: FastAPI service for scraping, OCR, auth, and parcel workflows.
- backend-core: NestJS + TypeORM API with modular domain structure.
- frontend: Vite + React app.
- scraper: Supporting scraper assets/scripts.

## Folder Structure

- README.md: System overview.
- QUICK_START.md: Fast onboarding for owners/devs/agents.
- CONTEXT.md: Single source of truth for architecture and current status.
- TRANSITION_PLAN.md: Living plan for active features, bugs, and technical debt.
- roles/: Role definitions and role-specific checklists.
- rules/: Auto-applied conventions and quality gates.
- workflows/: End-to-end workflow instructions.
- templates/: Task template used for all non-trivial work.

## Non-Negotiable Operating Rules

1. Every non-trivial task must use templates/TASK_TEMPLATE.md.
2. Every completed task must update CONTEXT.md with a delta entry.
3. Every bug report must be reflected in TRANSITION_PLAN.md until closed.
4. Every merged change must include techniques used and validation evidence.
5. If a change touches multiple apps, document cross-app impact explicitly.

## Definition of Done

A task is done only when all are true:
- Code implemented and reviewed.
- Relevant tests/build checks pass.
- CONTEXT.md updated.
- TRANSITION_PLAN.md updated (if feature/bug affected roadmap or risk).
- Handoff note added in the task file.

## How New Devs/Agents Should Start

1. Read QUICK_START.md.
2. Read CONTEXT.md.
3. Open or create a task from templates/TASK_TEMPLATE.md.
4. Follow workflows/development-workflow.md.
5. Update context docs before final handoff.
