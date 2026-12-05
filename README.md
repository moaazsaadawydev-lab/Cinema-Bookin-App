# Cinema — Film Ticket Booking System

A full-stack movie ticket booking platform built with an **Nx Monorepo (`pnpm`)**, **NestJS Modular Monolith**, **Next.js (App Router)**, **PostgreSQL**, **Redis**, **RabbitMQ**, **Socket.IO**, **MinIO**, and **Docker**.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Socket.IO Client
- **Backend:** NestJS 12 (HTTP API + Socket.IO Gateway + Background Worker), Swagger/OpenAPI
- **Database & Cache:** PostgreSQL 16 (Prisma), Redis 7
- **Messaging & Storage:** RabbitMQ 3, MinIO (S3-compatible object storage)
- **Monorepo & Quality:** Nx 24, pnpm 11, TypeScript, ESLint (`@nx/enforce-module-boundaries`), Jest
- **Containers:** Docker & Docker Compose (WSL-friendly, container-only `node_modules`)

---

## Architecture Overview

This project uses a **Modular Monolith** architecture:

- **`apps/api`** — NestJS HTTP server + Socket.IO gateway for live seat updates.
- **`apps/worker`** — NestJS background worker for RabbitMQ jobs, outbox events, QR ticket generation, and cleaning up expired seat holds.
- **`apps/web`** — Next.js frontend serving Customer, Staff, and Admin views.
- **`libs/modules/*`** — Self-contained business domains (`auth`, `catalog`, `venues`, `showtimes`, `reservations`, `payments`, `ticketing`, `notifications`). Both `api` and `worker` share these modules without network overhead.
- **`libs/infrastructure/*`** — Shared technical adapters (`database`, `cache`, `messaging`, `storage`).
- **`libs/shared/*`** — Pure TypeScript contracts, env validation, and UI components (`contracts`, `config`, `ui`).

### Module Boundary Rules

Enforced automatically by ESLint (`@nx/enforce-module-boundaries`):

| Layer | Can Import From | Cannot Import From |
| :--- | :--- | :--- |
| `apps/web` (`scope:web`) | `libs/shared/*` | `libs/modules/*`, `libs/infrastructure/*` |
| `apps/api`, `apps/worker` (`type:app`) | `libs/modules/*`, `libs/infrastructure/*`, `libs/shared/*` | `apps/web` |
| `libs/modules/*` (`type:module`) | Other module `index.ts`, `libs/infrastructure/*`, `libs/shared/*` | Another module's private `lib/` files |
| `libs/shared/*` (`scope:shared`) | `libs/shared/*` only | Any backend or database library |

---

## Project Structure

```text
Cinema/
├── .devcontainer/
│   └── devcontainer.json          # Attach your IDE inside the Docker dev container
├── docker/
│   ├── Dockerfile.dev             # Node 24 + pnpm dev container
│   ├── api.Dockerfile             # Production API image
│   ├── worker.Dockerfile          # Production Worker image
│   └── web.Dockerfile             # Production Next.js image
├── apps/
│   ├── api/                       # NestJS REST API + Socket.IO server
│   ├── worker/                    # NestJS background worker
│   └── web/                       # Next.js App Router frontend
│       └── src/
│           ├── app/               # Route groups: (public), (auth), (customer), (staff), (admin)
│           ├── features/          # Feature UI, hooks, and API calls
│           └── lib/               # API client, Socket.IO client, auth helpers
├── libs/
│   ├── modules/                   # auth, catalog, venues, showtimes, reservations, payments, ticketing, notifications
│   ├── infrastructure/            # database, cache, messaging, storage
│   └── shared/                    # contracts, config, ui
├── docker-compose.yml             # Local dev stack (Postgres, Redis, RabbitMQ, MinIO, api, worker, web)
├── .env.example                   # Environment variable template
├── nx.json
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
└── eslint.config.mjs
```

---

## Build Roadmap

- **Part 1 (Done):** Nx monorepo structure, Docker dev/prod setup, NestJS `api` & `worker` skeletons, Next.js App Router structure, shared contracts & UI, and ESLint module boundaries.
- **Part 2 (Next):** Connect PostgreSQL (Prisma schema + anti-double-booking unique index), Redis, RabbitMQ, and MinIO.
- **Part 3:** Auth & RBAC (`CUSTOMER`, `STAFF`, `ADMIN`), Movie Catalog, Cinemas/Halls seat layout builder, and Showtimes.
- **Part 4:** Concurrency-safe seat holds (10-minute timer), live Socket.IO seat map, and Sandbox checkout.
- **Part 5:** RabbitMQ Transactional Outbox, QR ticket generation to MinIO, and Staff QR check-in.
- **Part 6:** Full Next.js frontend integration and end-to-end testing.

---

## Getting Started (Docker & WSL)

All packages and services run inside Docker containers so your host machine stays clean.

### 1. Create `.env`

```bash
cp .env.example .env
```

Update `.env` with strong passwords and secrets (at least 24+ characters for passwords and 32+ characters for `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`). Never commit `.env` to Git.

### 2. Install Dependencies Inside Docker

```bash
docker compose run --rm --no-deps tools pnpm install
```

> **Note:** `node_modules` on your host machine will remain empty because packages are stored inside the `cinema_node_modules` Docker volume. For full editor autocomplete, open the project using **Dev Containers** (`.devcontainer/devcontainer.json`).

### 3. Start the Stack

```bash
docker compose up -d
```

### 4. Local Service URLs

| Service | URL |
| :--- | :--- |
| **Web App (Next.js)** | `http://localhost:3000` |
| **API Health Check** | `http://localhost:3001/api/health` |
| **Swagger API Docs** | `http://localhost:3001/docs` |
| **RabbitMQ Management** | `http://localhost:15673` |
| **MinIO Console** | `http://localhost:9011` |

---

## Useful Commands (Inside Docker)

```bash
# Run lint, typecheck, and unit tests across all projects
docker compose run --rm --no-deps tools pnpm nx run-many -t lint typecheck test

# Run production builds for api, worker, and web
docker compose run --rm --no-deps tools pnpm nx run-many -t build

# Stop all containers
docker compose down
```

---

## Security Notes

- In `docker-compose.yml` (development), database/cache/queue ports are bound to `127.0.0.1` only.
- For production deployments, use `expose:` for internal services instead of publishing host `ports:`, disable Swagger `/docs`, restrict CORS origins, and run containers as a non-root user.
