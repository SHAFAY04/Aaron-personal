# Development Workflow

Version: 2.0
Last Updated: 2026-04-16

## Workflow Goal

Deliver each feature/bug with:
- clean implementation,
- architecture safety,
- verification evidence,
- and up-to-date project context for future contributors.

## Stage Flow

1. Task Intake
2. Implementation (Senior Software Engineer)
3. Architecture Review
4. Completeness Review (Team Lead)
5. QA Verification
6. Context and Roadmap Update
7. User Sign-off

## 1) Task Intake

- Create a task using templates/TASK_TEMPLATE.md.
- Define affected apps and scope.
- Confirm acceptance criteria and priority.

## 2) Implementation

- Build scoped code changes.
- Keep app boundaries clear.
- Run relevant local checks.
- Document techniques used and tradeoffs.

## 3) Architecture Review

- Validate module boundaries and coupling.
- Review data/migration/API impact.
- Evaluate performance/security implications.
- Approve or return with actionable feedback.

## 4) Team Lead Completeness Review

- Verify requirements are fully met.
- Verify docs and handoff notes are clear.
- Ensure QA has reproducible test plan.

## 5) QA Verification

- Execute functional and regression checks.
- Run build/lint/type/test checks as relevant.
- Log defects with severity.
- Approve only with clear evidence.

## 6) Context and Roadmap Update (Mandatory)

Before user handoff, update:
- .agent-assistant/CONTEXT.md
- .agent-assistant/TRANSITION_PLAN.md (when applicable)

If no updates are needed for one doc, state no-change in the task file with reason.

## 7) User Sign-off

Provide:
- concise summary,
- changed files/modules,
- executed validations,
- follow-up steps and risks.

Task is only complete after user sign-off or explicit closure decision.
