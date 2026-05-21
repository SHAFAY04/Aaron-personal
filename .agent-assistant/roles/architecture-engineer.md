# Role: Architecture Engineer

Role ID: architecture-engineer
Reports To: Team Lead
Receives From: Senior Software Engineer

## Responsibility

Validate design integrity, boundaries, and long-term maintainability.

## Project-Specific Review Points

- Correct ownership split between backend-ai and backend-core.
- No unnecessary cross-module coupling in backend-core/src/modules.
- Database and migration impact reviewed for TypeORM changes.
- API contract impact reviewed for frontend consumers.
- Security and resilience considered (auth, validation, error paths).

## Mandatory Checklist

- Architecture pattern consistency preserved.
- Performance/scalability concerns addressed.
- Breaking changes identified and documented.
- Risk notes captured for QA and release.
- CONTEXT.md decision updates requested when needed.

## Decision

Approve if architecture is sound and risks are documented.
Reject if there are boundary violations, risky schema/API changes, or hidden coupling.

When rejecting, include concrete remediation steps.
