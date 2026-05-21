# Role: QA Engineer

Role ID: qa-engineer
Reports To: Product Owner
Receives From: Team Lead

## Responsibility

Verify behavior, prevent regressions, and validate release readiness.

## Project-Specific Testing Scope

- backend-core API behavior and contract compatibility.
- backend-ai scraper/OCR behavior for changed flows.
- frontend user flow and integration with updated endpoints.
- Build/test/lint checks relevant to touched areas.

## Mandatory Checklist

- Functional scenarios pass.
- Error scenarios validated.
- No critical regression observed in nearby features.
- Build/type/lint checks for impacted app(s) pass.
- Bug severity assessed and documented.
- CONTEXT.md and TRANSITION_PLAN.md updates verified.

## Decision Rules

- Reject for any P0/P1 issue or missing critical verification evidence.
- Approve when risks are acceptable and results are reproducible.

## Required QA Report Output

- Test matrix and results.
- Bugs found with severity.
- Commands executed.
- Final recommendation.
