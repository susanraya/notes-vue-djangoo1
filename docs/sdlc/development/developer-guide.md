# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `e577a5e` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
This repository is a generated scaffold for a personal notes app (text list + search, no login, local-only) produced by the Quorq AI SDLC platform. It holds two separate applications: an approved Vue 3 + Vite frontend whose screens were reviewed and currently run on seeded sample data, and a Django REST Framework backend that has no approved architecture yet, so it ships with only a health-check endpoint and empty models/serializers/urls ready to be filled in. The intended stack (per the frontend README) is Vue 3, Django 5.1, PostgreSQL 16, deployed on AWS; docker-compose currently provisions only the Postgres database.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (compatible with Vite 6 / Vue 3, per frontend/package.json)
- Python 3.12 (matches backend/Dockerfile base image)
- pip
- Docker and Docker Compose (for the Postgres database in docker-compose.yml)
- PostgreSQL 16 client tools (optional, if not using Docker)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Backend: cd backend && pip install -r requirements.txt
3. Backend: python manage.py migrate --run-syncdb (creates tables from the current, empty models.py)
4. Backend: python manage.py runserver (serves on http://localhost:8000, exposing GET /health)
5. Frontend (new shell): cd frontend && npm install
6. Frontend: npm run dev to run the Vite dev server against seeded sample data
7. Optional: docker compose up -d from the repo root to start a Postgres 16 database container if wiring the backend to a real database
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| frontend dev | `npm run dev` | Starts the Vite dev server for the Vue 3 frontend (run from frontend/). |
| frontend build | `npm run build` | Bundles the frontend app; does not typecheck. |
| frontend preview | `npm run preview` | Serves the production build locally. |
| backend runserver | `python manage.py runserver` | Runs the Django development server (run from backend/, after migrate). |
| backend migrate | `python manage.py migrate --run-syncdb` | Creates database tables from models.py; no migrations are shipped in this scaffold. |
| db up | `docker compose up -d` | Starts the Postgres 16 container defined in docker-compose.yml. |
| gen:api | `npm run gen:api` | Exports the backend's OpenAPI spec and regenerates frontend/src/api/schema.ts from it (run from frontend/). |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/` | Django REST Framework service; currently only a health check, with empty models/serializers/urls as placeholders. |
| `backend/app` | The Django application: models.py, serializers.py, urls.py, apps.py, and api/ for view modules (all currently empty stubs). |
| `backend/config` | Django project config: settings.py, root urls.py (includes app.urls and the /health view), wsgi.py. |
| `backend/scripts` | export_openapi.py, used by the frontend's gen:api script to produce the OpenAPI spec. |
| `backend/tests` | pytest test suite (unit/ and integration/), including test_health.py. |
| `frontend/` | Vue 3 + Vite app with the approved, reviewed screens, currently running on seeded sample data. |
| `frontend/src` | App source: main.ts entry, api/ (generated client + schema), lib/ (ui, icons, api helpers), index.css. |
| `frontend/e2e` | Playwright end-to-end specs and support helpers. |
| `.devcontainer/` | Dev container configuration for the repository. |
| `docker-compose.yml` | Defines the Postgres 16 database service used for local/e2e runs. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend follows Django REST Framework structure: models in app/models.py, one serializer per model in app/serializers.py, views grouped by architecture component under app/api/, routes declared in app/urls.py and mounted under the root config/urls.py.
- No migrations are checked in; tables are created via `migrate --run-syncdb` directly from models.py.
- Backend linting/formatting uses ruff (ruff.toml), and tests use pytest with pytest-django; test dependencies live in requirements.txt rather than a separate file.
- All test runs (pytest, Vitest, Playwright) write JUnit XML to a fixed reports/junit/ path for the platform's test dashboard.
- Frontend screens are single-file Vue components; UI/icon vocabulary is centralized in src/lib/ui.ts and src/lib/icons.ts.
- Frontend never calls fetch directly for the API; all calls go through the generated client in src/api/client.ts, produced from the backend's OpenAPI spec via `npm run gen:api`.
- Vitest component tests live beside the components they test and run only on src/**/*.{test,spec}.ts; Playwright specs live in e2e/ and are run separately.
- Code style enforced via ESLint + Prettier on the frontend and ruff on the backend.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| frontend unit tests | `npm test` | Runs Vitest component tests with Vue Test Utils (frontend/). |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright acceptance tests from e2e/; builds/serves the frontend and boots the backend automatically unless E2E_BASE_URL is set. |
| install e2e browser | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs. |
| frontend lint | `npm run lint` | Runs ESLint over the whole frontend app; required to stay green as a development gate. |
| backend tests | `pytest` | Runs the Django test suite (backend/tests) via pytest-django, writing JUnit XML output. |
| backend lint | `ruff check .` | Lints the backend Python code. |
| backend format | `ruff format .` | Formats the backend Python code. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend returns 404 for everything except GET /health. | Expected for this scaffold: no architecture/endpoints were approved yet, so app/urls.py is empty; add routes there as the backend is built out. |
| Frontend screens don't reflect real backend data. | By design, the approved screens currently run on seeded sample data; wiring a screen to a real endpoint via the generated client in src/api/client.ts is a separate, later step. |
| Playwright e2e run fails to start the backend. | Its webServer command expects a Python virtualenv at backend/.venv; create one and install backend/requirements.txt there before running npm run test:e2e. |
| Playwright fails with a missing browser error. | Run npm run test:e2e:install to fetch Chromium before running npm run test:e2e. |
| Docker container for the database won't report healthy. | docker-compose.yml defines a pg_isready healthcheck for the db service; ensure port 5432 is free locally before running docker compose up -d. |
<!-- sdlc:auto:end troubleshooting -->
