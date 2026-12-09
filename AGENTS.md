# AI Development & Review Workflow (`AGENTS.md`)

This repository follows strict engineering guardrails for AI-assisted development.

## 1. Vertical Slicing & Planning
- Break features into small, independent **vertical slices** (see `docs/vertical-slices.md`) with explicit **Acceptance Criteria**.
- Always produce an **Implementation Plan** (files to modify/create, functions to add) and get approval before editing code.

## 2. Test & Type Guardrails
- **Strict Typing:** TypeScript `strict: true` must pass with zero errors (`npm run typecheck`).
- **Linting:** ESLint/Prettier must pass (`npm run lint`).
- **TDD Workflow:** Write unit/integration tests from the spec *before* implementing the feature, then run `npm test` until all tests pass.

## 3. Context Hygiene & Git Isolation
- Run each vertical slice in a **fresh session** with only relevant files loaded.
- Use a dedicated **Git branch** (`feat/<slice-name>`) or worktree per task for clean rollback.

## 4. Architecture & Security Review Checklist
Before merging any PR, verify:
1. **Data Flow & State:** Single source of truth; no duplicated or leaked state.
2. **Security & Edge Cases:** AuthZ/AuthN, input validation, rate limiting, timeout handling, no exposed API keys.
3. **Code Duplication:** Reuse existing helpers/utilities instead of reimplementing.

## 5. Living Documentation
- Update `AGENTS.md`, `.agent/skills/project-standards/SKILL.md`, or `docs/` **in the same commit** whenever directory structure, schemas, or conventions change.
