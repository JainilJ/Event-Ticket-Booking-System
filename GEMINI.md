# Agent Guidelines (GEMINI.md)

This file defines mandatory engineering rules for any AI agent working on this repository. Every rule below must be strictly followed throughout the project lifecycle.

## 1. Strict Test-Driven Development (TDD)
- Follow the **Red-Green-Refactor** cycle across the entire project, especially for all backend business logic, API endpoints, and core frontend user flows.
- **Red:** Write failing test(s) for a single, focused requirement first. Run the test suite to verify the test fails for the expected reason, then commit.
- **Green:** Write the minimal production code required to make the failing test(s) pass. Run the full test suite to verify everything passes, then commit.
- **Refactor:** Improve structure, readability, or eliminate duplication only while tests are green. Re-run tests to confirm nothing broke, then commit.
- Never write production feature code first and bolt tests on afterward.

## 2. Clean Coding & Low-Level Design (LLD) Principles
- Strictly follow **SOLID**, **DRY**, and **YAGNI**.
- Apply appropriate design patterns where genuinely justified (e.g., dependency injection for testability such as clock/time providers, repository/service separation in MVC). Avoid unnecessary abstraction or over-engineering.
- **Production-grade naming:** All variables, functions, methods, classes, types, and filenames must be clear, consistent, and self-explanatory. Avoid cryptic abbreviations (`e`, `res2`, `tmp`, `mgr`, `data`).

## 3. Code Documentation & Style
- Prefer self-explanatory code and naming over comments.
- Add concise, single-line comments only where the *why* (business rule, invariant, locking order, edge case) is not immediately obvious from the code.
- **No large multi-line comment blocks** in source code.
- **No emojis** anywhere in code, comments, logs, or commit messages.

## 4. Architecture & Design Decision Documentation
- All architecture choices and significant engineering decisions made by the developer must be documented in the `docs/` directory (`docs/architecture.md` and `docs/decisions/` as Architecture Decision Records).
- Keep these documents updated whenever a new architectural or design decision is finalized.

## 5. Git Workflow & Commit Granularity
- Commit frequently in **small, cohesive, logical chunks** that narrate the development journey (e.g., separate Red, Green, and Refactor commits).
- Never bundle large unrelated changes or an entire feature into a single bulk commit.
- Use clear, descriptive commit messages (e.g., `test: ...`, `feat: ...`, `refactor: ...`, `chore: ...`, `docs: ...`).

## 6. AI Co-Authorship Policy
- Every commit where an AI tool assisted (code generation, tests, refactoring, debugging, docs, or boilerplate) **must** include the AI tool as a co-author.
- Add **two empty lines** at the end of the commit message followed by the `Co-authored-by` trailer:

```text
feat: implement user registration endpoint

Added registration controller, service validation, and password hashing.


Co-authored-by: <AI Tool Name> <AI@users.noreply.github.com>
```

## 7. `prompts/` Folder Immutability (Strict)
- The `prompts/` directory at the repository root stores raw, unedited AI chat/prompt history required for assessment compliance.
- **Strictly do not modify, summarize, convert, reformat, or delete** any chat history files inside `prompts/`. Treat `prompts/` as read-only for the agent.
