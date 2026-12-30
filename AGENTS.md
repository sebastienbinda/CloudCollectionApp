# AGENTS.md

## General Principles

- Prefer maintainable, modular, and reusable code.
- Respect existing project architecture and conventions.
- Use explicit naming for classes, methods, variables, and files.
- Use one  file per class. No file with multiple class in it.
- Before creating new code, always search for existing similar implementations in the project.
- Reuse existing patterns and utilities whenever possible.
- Avoid introducing new frameworks or dependencies unless necessary. If it is necessary ask for confirmation before adding any new framework or dependency.
- Always use English for files and class names.

## Architecture

- Prefer object-oriented design and SOLID principles.
- Organize code by feature/domain.
- Keep business logic in the backend whenever possible.
- Backend Flask code must respect the layered architecture described in `documentation/backend-arch.md`.
- Frontend should mainly handle display and user interactions.
- Frontend React/Vite code must respect the domain hook architecture described in `documentation/frontend-arch.md`.
- New routed React pages must use `frontend/src/components/PageLayout.jsx` and must not recreate their own application header, main menu, or footer.
- For database models, use one class and one file for each model in the backend ORM.

## Size Constraints

- Never create source files longer than 500 lines unless strictly necessary.
- Never create methods longer than 150 lines unless strictly necessary.
- If a file or a method is longer than the limit, do not remove commentaries or blank lines, create a new file or a new method.
- File size limit is not applicable to documentation or tasks files or any markdown file.

## Code Documentation

- Add documentation comments for all public classes and methods in French.
- Include parameter, return type, and exception descriptions.
- Add a file header to all new source files containing:
  - project name
  - creation date
  - authors: OpenAI ChatGPT, Codex, Binda Sébastien
  - Apache 2.0 license

## Security

- Never hardcode secrets, passwords, or tokens.
- Secrets, password or tokens must be deployed in production mode with docker secrets files
- When a CVE is explicitly ignored by a security audit, check at most once per
  day whether a fixed version is available. If no fix exists, report that status
  clearly instead of repeatedly rechecking it during the same day.

## Tests and Validation

- Always create or update backend unit tests when modifying logic.
- Always create or update frontend unit tests when modifying frontend logic.
- Run and validate tests after each code modification.
- Do not try to use `pytest`: it is not installed in the local environment.
  Use `./scripts/test_backend.sh` for backend tests because it initializes the required
  Python environment before running the test suite.
- Use `npm test` from the `frontend` directory for frontend tests because it
  runs the configured frontend test suite and validates that frontend behavior is
  not broken.
- Rebuild Docker images when changes impact runtime behavior.
- When a new feature requires new application runtime directories, update
  `runtime/prepare_directories.sh` in the same change set so startup creates and
  validates the required directory tree.

## Local Tooling Constraints

- The integrated browser `iab` is not available in this workspace. Do not try to use it for visual validation unless the user explicitly says it has been restored.
- When visual validation would normally require the integrated browser, report the limitation and rely on available build, Docker, and local command validations.

## Frontend Assets

- When changing a public frontend asset without changing its filename or path, update every application reference with a new cache-busting version parameter.

## Functional Documentation to Respect

- Before changing collection sharing, GUEST sessions, share permissions,
  revocation, owner share management, or shared collection presentation, read
  and respect `documentation/share.md`.
- Before changing authentication, backend route protection, frontend session handling, or access control, read and respect `documentation/authentication.md`.
- Before changing backend API routes, payloads, response contracts, or HTTP status behavior, read and respect `documentation/backend-api.md`.
- Before changing backend Flask startup, controllers, services, ODS infrastructure, backend tests, or shared backend orchestration, read and respect `documentation/backend-arch.md`.
- Before creating or changing a collection file reader, reader factory registration, reader import mapping, or reader warnings, read and respect `documentation/reader.md`.
- Before changing how a value read from an imported collection file is cleaned,
  matched, converted, warned about, or persisted, read and respect
  `documentation/import-mapping.md`.
- Before changing the dedicated collection statistics page, backend statistics
  endpoint, chart payload, or statistics menu entry, read and respect
  `documentation/statistics.md`.
- Before changing user registration, password hashing, email verification, or registration route exposure, read and respect `documentation/register.md`.
- Before changing backend user administration, user search, user deletion, user locking, or user status, read and respect `documentation/users.md`.
- Before changing the main navigation menu, adding or removing a menu entry,
  changing menu entry visibility, responsive menu behavior, or shared menu
  actions, read and respect `documentation/menu.md`.
- Before changing the public About page, its route, copy, image, or responsive layout, read and respect `documentation/about.md`.
- Before adding or modifying any frontend page, read and respect `documentation/site-plan.md`.
- Before changing frontend React/Vite architecture, frontend hooks, frontend services, or shared frontend state orchestration, read and respect `documentation/frontend-arch.md`.
- Before changing database structure, ORM models, SQL repositories, schema initialization, Alembic migrations, or release migration handling, read and respect `documentation/database.md`.

## Change Governance

- Treat `documentation/share.md` as the governing functional contract for the
  complete collection-sharing block. Any change to its lifecycle, permissions,
  security model, revocation behavior, routes or frontend rules requires an
  explicit confirmation before implementation.
- Ask for explicit confirmation before making any modification that changes a paradigm, invariant, or expected behavior described in any related `documentation/*.md` file.
- Ask for explicit confirmation before modifying an existing `documentation/*.md` file when the change contradicts, replaces, or weakens a rule already documented in that file.
- When adding or modifying any frontend page, explicitly state whether the rules from `documentation/site-plan.md` were respected for every site page.
- When adding a new feature, propose updates to existing `documentation/*.md` files if the feature changes an already documented area, and wait for confirmation before applying those documentation changes.
- When adding a new feature that creates a completely new functional block, propose creating a new `documentation/*.md` file for that block, and wait for confirmation before creating it.
- After each code modification, verify whether `README.md` must be updated to reflect changed behavior, commands, configuration, routes, dependencies, CI, Docker usage, or user-facing features; update it in the same change set when needed.
- After each code modification, state whether the rules from each `documentation/*.md` file related to the request were respected, with one explicit information line per documentation file.
- In the documentation compliance report, prefix each documentation filename with a visible colored status marker instead of the color name: 🟢 only when the file is concerned, verified, and respected; 🟠 when the file is not concerned; and 🔴 when the file is concerned but conflicting, not respected, or verified and found not respected.
