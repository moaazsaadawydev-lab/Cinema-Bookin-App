# Cinema — Film Ticket Booking System

A full-stack movie ticket booking platform built with an **Nx Monorepo (`pnpm`)**, **NestJS Modular Monolith**, **Next.js (App Router)**, **PostgreSQL**, **Redis**, **RabbitMQ**, **Socket.IO**, **MinIO**, and **Docker**.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Socket.IO Client
- **Backend:** NestJS 12 (HTTP API + Socket.IO Gateway + Background Worker), Swagger/OpenAPI
- **Database & Cache:** PostgreSQL 16 (Prisma), Redis 7
- **Messaging & Storage:** RabbitMQ 3, MinIO (S3-compatible object storage), ClamAV (antivirus scanning), `sharp` (image processing)
- **Monorepo & Quality:** Nx 24, pnpm 11, TypeScript, ESLint (`@nx/enforce-module-boundaries`), Jest
- **Containers:** Docker & Docker Compose (WSL-friendly, `.dockerignore` + Linux `node_modules` volume)

---

## Architecture Overview

This project uses a **Modular Monolith** architecture:

- **`apps/api`** — NestJS HTTP server + Socket.IO gateway for live seat updates.
- **`apps/worker`** — NestJS background worker for RabbitMQ jobs, outbox events, QR ticket generation, and cleaning up expired seat holds.
- **`apps/web`** — Next.js frontend serving Customer, Staff, and Admin views.
- **`libs/modules/*`** — Self-contained business domains (`auth`, `catalog`, `venues`, `showtimes`, `reservations`, `payments`, `ticketing`, `notifications`, `media`). Both `api` and `worker` share these modules without network overhead.
- **`libs/infrastructure/*`** — Shared technical adapters (`database`, `cache`, `messaging`, `storage`).
- **`libs/shared/*`** — Pure TypeScript contracts, env validation, and UI components (`contracts`, `config`, `ui`).

### High-Level System Design

```mermaid
flowchart TB
    Browser["Customer / Staff / Admin Browser"] --> Web["Next.js Web (apps/web :3000)"]
    Browser -->|"REST + Socket.IO"| API["NestJS API (apps/api :3001)"]
    Browser -->|"Presigned PUT (raw) / GET (processed)"| MinIO[("MinIO S3 (:9010)")]

    subgraph Core["Shared Backend Modules (libs/modules/*)"]
        Media["media"]
        Notif["notifications"]
        Auth["auth (Part 3)"]
        Catalog["catalog / venues / showtimes"]
        Booking["reservations / payments / ticketing"]
    end

    API --> Core
    Worker["NestJS Background Worker (apps/worker)"] --> Core

    API -->|"Prisma 7 (pg adapter)"| PG[("PostgreSQL 16 (outbox_events, notifications)")]
    API -->|"Cache + Socket.IO Redis Adapter"| Redis[("Redis 7 (ACL enabled)")]
    API -->|"Magic bytes / S3 / AV"| MinIO
    API -->|"zINSTREAM scan (:3310)"| ClamAV["ClamAV Antivirus"]

    Worker -->|"FOR UPDATE SKIP LOCKED (every 3s)"| PG
    Worker <-->|"Consume / Retry (5s TTL) / DLQ"| RMQ[("RabbitMQ 3")]
    Worker -->|"Redis Socket.IO Emitter"| Redis
    Worker -->|"Nodemailer SMTP (:1025)"| Mailpit["Mailpit (:8025) / Production SMTP"]
```

### Core Architectural Patterns

| Pattern | How Cinema Uses It | Why It Matters |
| :--- | :--- | :--- |
| **Modular Monolith** | One NestJS codebase organized into strict domain libs (`libs/modules/*`), run as `api` + `worker` apps. | Avoids distributed-transaction headaches while keeping clean walls so hot modules can be extracted later. |
| **Transactional Outbox** | Callers insert domain data + an `outbox_events` row (`isPublished = false`) inside the **same PostgreSQL transaction**. | Guarantees events are never lost even if RabbitMQ restarts or crashes right after a DB commit. |
| **Multi-Worker Safe Relay** | `OutboxRelayJob` polls every 3s using `SELECT ... FOR UPDATE SKIP LOCKED`. | Multiple `worker` replicas can run safely without publishing duplicate emails or events. |
| **Retry Queue + DLQ** | Failed RabbitMQ jobs move to `notifications.dispatch.retry` (5s TTL) up to 3 attempts before `cinema.dlq`. | Absorbs temporary SMTP/network glitches without dropping messages or blocking the main queue. |
| **Cross-Process Real-Time** | `apps/api` uses `@socket.io/redis-adapter`; `apps/worker` uses `@socket.io/redis-emitter` (key `cinema-socketio`). | Background jobs processed in `worker` push live Socket.IO alerts to browsers connected to `api`. |
| **Direct-to-Storage Uploads** | Browsers upload raw files straight to MinIO via 5-minute presigned PUT URLs; server scans, edits, and moves to `processed/`. | Keeps heavy file traffic off the API server while blocking malicious raw uploads from becoming public. |
| **Seat Concurrency (Planned Part 4)** | PostgreSQL partial unique index on `(showtime_id, seat_id)` where status is `HELD`/`CONFIRMED` + Redis caching. | Makes PostgreSQL the single source of truth so two users can never book the same seat twice. |

### Database Schema Overview (Implemented)

Managed with **Prisma 7** (`prisma.config.ts` + `@prisma/adapter-pg`, building connection URLs from `POSTGRES_*` variables when `DATABASE_URL` is omitted):

| Table | Key Columns | Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| **`outbox_events`** | `id` (UUID), `eventType`, `payload` (JSON), `isPublished`, `publishedAt`, `createdAt` | `idx_outbox_unpublished` (`isPublished`, `createdAt`) | Durable event queue written atomically with business data and relayed to RabbitMQ. |
| **`notifications`** | `id` (UUID), `userId`, `type`, `title`, `message`, `data` (JSON), `isRead`, `readAt`, `createdAt` | `idx_notifications_user_read` (`userId`, `isRead`, `createdAt`) | Persistent in-app notification inbox so offline users never miss alerts. |

### RabbitMQ Topology

| Component | Name | Type / Settings | Purpose |
| :--- | :--- | :--- | :--- |
| **Main Exchange** | `cinema.events` | `topic` (durable) | Primary domain event exchange. |
| **Dead-Letter Exchange** | `cinema.dlx` | `direct` (durable) | Routes permanently failed jobs to the DLQ. |
| **Dead-Letter Queue** | `cinema.dlq` | durable | Stores messages that failed after `maxRetries` (`3`). |
| **Dispatch Queue** | `notifications.dispatch` | durable, DLX → `cinema.dlq` | Consumed by `NotificationConsumerJob` (`prefetch: 10`). |
| **Retry Delay Queue** | `notifications.dispatch.retry` | durable, TTL `5000ms`, DLX → `cinema.events` | Holds failed notification messages for 5s before re-delivery (`x-retry-count`). |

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
│   ├── modules/                   # auth, catalog, venues, showtimes, reservations, payments, ticketing, notifications, media
│   ├── infrastructure/            # database, cache, messaging, storage
│   └── shared/                    # contracts, config, ui
├── docker-compose.yml             # Local dev stack (Postgres, Redis, RabbitMQ, MinIO, ClamAV, api, worker, web)
├── .dockerignore                  # Keeps host node_modules/dist/.next out of Docker build context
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
- **Part 1.5 — Media Service (Done):** MinIO `StorageService` (dual-client presigned URLs, safe download headers), `sharp` image editing (crop, rotate, circular `400×400` avatar mask, WebP/JPEG compression), standard presets enum (`media-presets.enum.ts`), magic-byte checks, pixel-bomb limits, and ClamAV antivirus container.
- **Part 2 — Notifications & Transactional Outbox (Done, Production-Hardened):** PostgreSQL + Prisma 7 (`outbox_events` with `FOR UPDATE SKIP LOCKED` + persistent `notifications` table), Redis ACL (`ioredis`, `@socket.io/redis-adapter`, `@socket.io/redis-emitter` for `worker` → `Redis` → `api` → browser delivery), RabbitMQ (`amqplib`, 5s delay retry queue up to 3 attempts + DLQ `cinema.dlq`), `OutboxRelayJob` cron, `NotificationConsumerJob`, Handlebars (`.hbs`) email templates bundled in production Docker images, Nodemailer + Mailpit (`http://localhost:8025`), and REST endpoints (`GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`).
- **Part 3 (Next):** User / Auth Service (`Register`, `Login`, email verification via Notifications, profile avatars via Media, JWT & RBAC).
- **Part 4:** Concurrency-safe seat holds (10-minute timer), live Socket.IO seat map, and Sandbox checkout.
- **Part 5:** RabbitMQ Transactional Outbox, QR ticket generation to MinIO, and Staff QR check-in.
- **Part 6:** Full Next.js frontend integration and end-to-end testing.

---

## Media Service (`libs/modules/media` + `libs/infrastructure/storage`)

Direct-to-MinIO uploads using presigned URLs, followed by server-side security scanning and image editing:

1. **Standard Image Presets (`libs/shared/contracts/src/lib/media-presets.enum.ts`):**
   - `AVATAR`: `400×400` (`1:1`, circular alpha mask in `webp`, max 5 MB)
   - `POSTER`: `800×1200` (`2:3`, `webp`, max 10 MB)
   - `BANNER`: `1920×1080` (`16:9`, `webp`, max 15 MB)
   - `THUMBNAIL`: `600×400` (`3:2`, `webp`, max 5 MB)
   - `TRAILER`: `video/mp4` / `video/webm` (max 200 MB)
2. **Security Protections:**
   - **Magic-byte validation** (`media-security.util.ts`) inspects actual file headers (JPEG, PNG, WebP, MP4, WebM) instead of trusting MIME headers.
   - **ClamAV antivirus scan** (`clamav` container on port `3310` via `zINSTREAM`) scans uploaded raw files before publishing.
   - **Pixel-bomb limit** (`limitInputPixels: 25_000_000` in `sharp`) and metadata stripping.
   - **Safe MinIO headers** (`ContentDisposition`, `x-content-type-options: nosniff`, and private `raw/` prefix).
3. **Endpoints (`/api/media`):**
   - `POST /api/media/presign` — generate a 5-minute MinIO presigned PUT URL (`raw/<purpose>/<uuid>.<ext>`)
   - `POST /api/media/process` — scan, crop/rotate/resize/compress with `sharp`, publish to `processed/`, and delete `raw/`
   - `GET /api/media/url?key=...` — generate a temporary signed download URL (`attachment`)
   - `DELETE /api/media?key=...` — delete a stored object from MinIO

### Endpoint Sequence Diagrams

#### 1. `POST /api/media/presign` (+ Direct Upload to MinIO)

```mermaid
sequenceDiagram
    actor Client as Browser / Client
    participant Ctrl as MediaController
    participant Svc as MediaService
    participant Store as StorageService
    participant MinIO as MinIO (cinema-media)

    Client->>Ctrl: POST /api/media/presign (purpose, contentType, fileSizeBytes)
    Ctrl->>Svc: createPresignedUpload(dto)
    Svc->>Svc: Validate MIME type & max size via MEDIA_PRESETS
    alt Invalid type or size
        Svc-->>Client: 400 Bad Request
    else Valid request
        Svc->>Svc: Generate key "raw/{purpose}/{uuid}.{ext}"
        Svc->>Store: createPresignedPutUrl(bucket, key, contentType, 300s)
        Store-->>Svc: Signed PUT URL (MINIO_PUBLIC_ENDPOINT)
        Svc-->>Client: 201 Created { objectKey, uploadUrl, expiresInSeconds }
        Client->>MinIO: PUT uploadUrl (raw file bytes directly to MinIO)
        MinIO-->>Client: 200 OK
    end
```

#### 2. `POST /api/media/process` (Security Scan + Image Editing)

```mermaid
sequenceDiagram
    actor Client as Browser / Client
    participant Ctrl as MediaController
    participant Svc as MediaService
    participant Store as StorageService
    participant MinIO as MinIO (cinema-media)
    participant AV as ClamAV (clamd:3310)
    participant Sharp as MediaProcessorService (sharp)

    Client->>Ctrl: POST /api/media/process (rawObjectKey, purpose, edits)
    Ctrl->>Svc: processUploadedMedia(dto)
    Svc->>Svc: assertSafeObjectKey(rawObjectKey, "raw/")
    Svc->>Store: headObject(bucket, rawObjectKey)
    Store->>MinIO: HEAD object
    MinIO-->>Store: contentLength, contentType (or 404 Not Found)
    Svc->>Store: getObjectBuffer(bucket, rawObjectKey)
    Store->>MinIO: GET raw object bytes
    MinIO-->>Svc: rawBuffer
    Svc->>Svc: assertValidMagicBytes(rawBuffer, allowedMimeTypes)
    Svc->>AV: zINSTREAM scanBuffer(rawBuffer)
    alt Infected file
        AV-->>Svc: FOUND
        Svc-->>Client: 400 Bad Request ("failed antivirus scan")
    else Clean file (OK)
        AV-->>Svc: OK
        alt Purpose is TRAILER
            Svc->>Store: putObjectBuffer("processed/trailer/{uuid}.{ext}")
            Svc->>Store: deleteObject(rawObjectKey)
            Svc-->>Client: 201 Created { objectKey, publicUrl, format, sizeBytes }
        else Purpose is Image (AVATAR / POSTER / BANNER / THUMBNAIL)
            Svc->>Sharp: processImage(rawBuffer, purpose, edits)
            Sharp->>Sharp: Auto-orient -> Crop -> Rotate -> Resize -> Circle mask (AVATAR) -> Compress
            Sharp-->>Svc: editedBuffer + width, height, sizeBytes
            Svc->>Store: putObjectBuffer("processed/{purpose}/{uuid}.{format}", inline, nosniff)
            Svc->>Store: deleteObject(rawObjectKey)
            Svc-->>Client: 201 Created { objectKey, publicUrl, format, width, height, sizeBytes }
        end
    end
```

#### 3. `GET /api/media/url?key=...`

```mermaid
sequenceDiagram
    actor Client as Browser / Client
    participant Ctrl as MediaController
    participant Svc as MediaService
    participant Store as StorageService
    participant MinIO as MinIO (cinema-media)

    Client->>Ctrl: GET /api/media/url?key={objectKey}
    Ctrl->>Svc: getSignedDownloadUrl(objectKey)
    Svc->>Svc: assertSafeObjectKey(objectKey)
    Svc->>Store: headObject(bucket, objectKey)
    Store->>MinIO: HEAD object
    MinIO-->>Store: Exists (or 404 Not Found)
    Svc->>Store: createPresignedGetUrl(bucket, objectKey, 300s, "attachment")
    Store-->>Svc: Signed GET URL
    Svc-->>Client: 200 OK { objectKey, url, expiresInSeconds }
```

#### 4. `DELETE /api/media?key=...`

```mermaid
sequenceDiagram
    actor Client as Browser / Client
    participant Ctrl as MediaController
    participant Svc as MediaService
    participant Store as StorageService
    participant MinIO as MinIO (cinema-media)

    Client->>Ctrl: DELETE /api/media?key={objectKey}
    Ctrl->>Svc: deleteMedia(objectKey)
    Svc->>Svc: assertSafeObjectKey(objectKey)
    Svc->>Store: deleteObject(bucket, objectKey)
    Store->>MinIO: DELETE object
    MinIO-->>Store: 204 No Content
    Svc-->>Client: 200 OK { deleted: true, objectKey }
```

#### 5. `GET /api/health`

```mermaid
sequenceDiagram
    actor Client as Browser / Monitor
    participant Health as HealthController
    participant Prisma as PrismaService

    Client->>Health: GET /api/health
    Health->>Prisma: isReady()
    Prisma-->>Health: boolean
    Health-->>Client: 200 OK { status: "ok", service: "cinema-api", databaseReady, timestamp }
```

---

## Notifications & Transactional Outbox Flow

### Production-Readiness Upgrades
1. **Cross-Process Live In-App Alerts (`worker` → `Redis` → `api` → Browser):** `apps/api` uses `@socket.io/redis-adapter` and `apps/worker` uses `@socket.io/redis-emitter` (both authenticated via Redis ACL `REDIS_USER` / `REDIS_PASSWORD` under key `cinema-socketio`) so alerts consumed by `apps/worker` reach browsers connected to `apps/api`.
2. **Persistent Offline Notifications (`notifications` table):** In-app notifications are saved in PostgreSQL (`isRead`, `readAt`, `createdAt`) before emitting, so offline users see missed alerts when they return.
3. **Automatic Retries Before Dead Letter Queue:** Failed RabbitMQ deliveries are republished to `notifications.dispatch.retry` (5-second TTL, dead-lettered back to `cinema.events`) up to **3 times** (`x-retry-count`) before being routed to `cinema.dlq`.
4. **Multi-Worker Safe Outbox Relay:** `OutboxService.publishPendingBatch()` uses a PostgreSQL transaction with `SELECT ... FOR UPDATE SKIP LOCKED` so multiple worker instances never publish duplicate events.
5. **Production Docker `.hbs` Templates:** Both `docker/worker.Dockerfile` and `docker/api.Dockerfile` copy `libs/modules/notifications/src/lib/templates` into the runner stage.

### Notifications Channel Routing by Purpose (`notification.contract.ts`)

| `NotificationType` | Channels | Email Template (`.hbs`) | Example Use |
| :--- | :--- | :--- | :--- |
| `EMAIL_VERIFICATION` | `EMAIL` | `email-verification.hbs` | 6-digit account verification code after registration |
| `PASSWORD_RESET` | `EMAIL` | `password-reset.hbs` | Password reset code |
| `SECURITY_ALERT` | `EMAIL` + `IN_APP` | `security-alert.hbs` | New device login or password change |
| `BOOKING_CONFIRMED` | `EMAIL` + `IN_APP` | `booking-confirmed.hbs` | Ticket confirmation after checkout |
| `SEAT_HOLD_EXPIRING` | `IN_APP` | — | Live warning before a 10-minute seat hold expires |

### Notifications REST Endpoints (`/api/notifications`)

> **Auth Transition Note:** Because the User / Auth service (Part 3) has not been implemented yet, `GET /api/notifications` and `PATCH /api/notifications/read-all` temporarily accept `?userId=...`. Once JWT authentication is added in Part 3, `userId` will be extracted **exclusively** from the verified `Authorization: Bearer <token>` header (`@CurrentUser()`) and ownership will be enforced on `PATCH /api/notifications/:id/read` to prevent IDOR attacks.

| Method & Path | Query / Body | Description |
| :--- | :--- | :--- |
| `POST /api/notifications/test` | JSON body (`SendTestNotificationDto`) | Enqueues a test notification into `outbox_events` (returns `403` in `production`). |
| `GET /api/notifications?userId=...` | Query: `userId` *(required until JWT)* | Returns the latest 50 notifications and total `unreadCount`. |
| `PATCH /api/notifications/:id/read` | Param: `id` | Marks one notification as read (`isRead: true`, `readAt`). Returns `404` if not found. |
| `PATCH /api/notifications/read-all?userId=...` | Query: `userId` *(required until JWT)* | Marks all unread notifications for the user as read and returns `{ updatedCount }`. |

#### Example: `POST /api/notifications/test`

```json
// Request
{
  "type": "SECURITY_ALERT",
  "userId": "user-123",
  "email": "guest@cinema.local",
  "data": {
    "fullName": "Moaz",
    "alertMessage": "New login detected from Chrome"
  }
}

// Response (201 Created)
{
  "outboxEventId": "9d762f66-de76-42bf-8bbc-7e890dd04446"
}
```

#### Example: `GET /api/notifications?userId=user-123`

```json
{
  "items": [
    {
      "id": "eec6c41e-afe9-48ee-a7bb-56ef8e058fcb",
      "userId": "user-123",
      "type": "SECURITY_ALERT",
      "title": "Security Alert",
      "message": "New login detected from Chrome",
      "data": {
        "fullName": "Moaz",
        "alertMessage": "New login detected from Chrome"
      },
      "isRead": false,
      "readAt": null,
      "createdAt": "2026-12-23T07:09:34.000Z"
    }
  ],
  "unreadCount": 1
}
```

#### Example: `PATCH /api/notifications/:id/read` & `PATCH /api/notifications/read-all`

```json
// PATCH /api/notifications/:id/read -> 200 OK
{
  "id": "eec6c41e-afe9-48ee-a7bb-56ef8e058fcb",
  "userId": "user-123",
  "type": "SECURITY_ALERT",
  "title": "Security Alert",
  "message": "New login detected from Chrome",
  "isRead": true,
  "readAt": "2026-12-23T07:10:02.000Z",
  "createdAt": "2026-12-23T07:09:34.000Z"
}

// PATCH /api/notifications/read-all?userId=user-123 -> 200 OK
{
  "updatedCount": 1
}
```

### Notifications Socket.IO Contract

- **Room Helper:** `user:<userId>:notifications` (`userNotificationRoom(userId)`)
- **Client → Server:** `join:user-notifications` (`{ userId }`), `leave:user-notifications` (`{ userId }`) *(will auto-join from verified JWT on connect in Part 3)*
- **Server → Client:** `notification.new` (payload matches `NotificationDto` above)

### 1. End-to-End Outbox, Retry/DLQ, Email & Cross-Process In-App Flow

```mermaid
sequenceDiagram
    actor Client as Browser / Client
    participant API as apps/api (Auth / Booking / Socket.IO + Redis Adapter)
    participant PG as PostgreSQL (outbox_events + notifications)
    participant Relay as apps/worker (OutboxRelayJob Cron)
    participant RMQ as RabbitMQ (cinema.events / dispatch)
    participant Retry as RabbitMQ (notifications.dispatch.retry, 5s TTL)
    participant DLQ as RabbitMQ (cinema.dlq)
    participant Consumer as apps/worker (NotificationConsumerJob)
    participant Notif as NotificationsService
    participant Mail as Nodemailer -> Mailpit / SMTP
    participant Redis as Redis Pub/Sub (@socket.io/redis-emitter)

    Note over Client,PG: 1. Atomic Write (Same DB Transaction)
    Client->>API: POST /api/auth/register (or /api/notifications/test)
    API->>PG: BEGIN -> INSERT Entity + outbox_events (isPublished = false) -> COMMIT
    API-->>Client: 201 Created (fast response, does not wait for delivery)

    Note over PG,RMQ: 2. Multi-Worker Safe Outbox Polling (Every 3s)
    loop Every 3 seconds
        Relay->>PG: BEGIN -> SELECT ... WHERE isPublished = false FOR UPDATE SKIP LOCKED
        PG-->>Relay: Locked pending events
        Relay->>RMQ: Publish durable message ("notification.dispatch")
        Relay->>PG: UPDATE outbox_events SET isPublished = true, publishedAt = NOW() -> COMMIT
    end

    Note over RMQ,Redis: 3. Consume, Persist, Deliver & Retry/DLQ
    RMQ->>Consumer: Deliver from "notifications.dispatch"
    Consumer->>Notif: processNotification(payload)
    Notif->>Notif: Resolve channels from NOTIFICATION_CHANNELS_BY_TYPE[payload.type]
    alt Channel includes EMAIL
        Notif->>Mail: Render .hbs template & send email (SMTP)
        Mail-->>Notif: Accepted (Mailpit UI http://localhost:8025)
    end
    alt Channel includes IN_APP
        Notif->>PG: INSERT INTO notifications (userId, type, title, message, data, isRead = false)
        PG-->>Notif: Saved Notification row (id, createdAt)
        Notif->>Redis: Emitter.to("user:{userId}:notifications").emit("notification.new", saved)
        Redis->>API: Forward event via @socket.io/redis-adapter
        API-->>Client: Live WebSocket event "notification.new"
    end
    alt Delivery succeeded
        Consumer->>RMQ: ACK message
    else Delivery failed & x-retry-count < 3
        Consumer->>Retry: Send to retry queue (x-retry-count + 1) & ACK original
        Note over Retry,RMQ: After 5s TTL expires, RabbitMQ routes back to "notifications.dispatch"
    else Delivery failed & x-retry-count >= 3
        Consumer->>DLQ: NACK (requeue=false) -> dead-lettered to "cinema.dlq"
    end
```

### 2. Fetching & Marking Notifications Read (`GET /api/notifications`, `PATCH .../read`)

```mermaid
sequenceDiagram
    actor Client as Browser / Client
    participant Ctrl as NotificationsController (apps/api)
    participant Svc as NotificationsService
    participant PG as PostgreSQL (notifications)

    Client->>Ctrl: GET /api/notifications?userId={userId}
    Ctrl->>Svc: listForUser(userId)
    Svc->>PG: SELECT latest 50 rows + COUNT(isRead = false)
    PG-->>Svc: items[], unreadCount
    Svc-->>Client: 200 OK { items, unreadCount }

    Client->>Ctrl: PATCH /api/notifications/{id}/read
    Ctrl->>Svc: markAsRead(id)
    Svc->>PG: SELECT by id -> UPDATE isRead = true, readAt = NOW()
    PG-->>Svc: Updated row (or 404 Not Found)
    Svc-->>Client: 200 OK { id, isRead: true, readAt, ... }

    Client->>Ctrl: PATCH /api/notifications/read-all?userId={userId}
    Ctrl->>Svc: markAllAsRead(userId)
    Svc->>PG: UPDATE notifications SET isRead = true, readAt = NOW() WHERE userId AND isRead = false
    PG-->>Svc: updatedCount
    Svc-->>Client: 200 OK { updatedCount }
```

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

> **Note:** Running `pnpm install --frozen-lockfile --ignore-scripts` locally populates `node_modules` for VS Code autocomplete, while `.dockerignore` excludes it from Docker builds and containers use their own Linux `cinema_node_modules` Docker volume.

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
| **Mailpit Email Inbox** | `http://localhost:8025` |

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

## Security Strategy

### Implemented Protections (Active Today)

| Area | Control | Details |
| :--- | :--- | :--- |
| **Media Upload Safety** | Magic-byte inspection | `media-security.util.ts` reads real binary headers (`JPEG`, `PNG`, `WebP`, `MP4`, `WebM`) instead of trusting client MIME headers. |
| **Malware Protection** | ClamAV Antivirus (`clamd`) | Streams raw uploads via `zINSTREAM` to the internal `clamav:3310` container before processing or publishing. |
| **Image DoS Protection** | Pixel-bomb limit & re-encoding | `sharp` enforces `limitInputPixels: 25_000_000`, strips EXIF/GPS metadata, and re-encodes outputs cleanly. |
| **Object Storage Hygiene** | Private `raw/` + safe headers | Only `cinema-media/processed/*` allows public read; objects use random UUID keys, `assertSafeObjectKey()` blocks `../` traversal, and responses include `ContentDisposition` and `x-content-type-options: nosniff`. |
| **Template Injection (XSS)** | Handlebars auto-escaping | `.hbs` templates escape all dynamic `{{...}}` values by default before rendering HTML emails. |
| **Redis Authentication** | Redis ACLs | `default` user is disabled; all `ioredis`, adapter, and emitter connections authenticate with `REDIS_USER` + `REDIS_PASSWORD`. |
| **Network Exposure (Dev)** | Loopback binding | `docker-compose.yml` binds `postgres`, `redis`, `rabbitmq`, `minio`, and `mailpit` ports to `127.0.0.1` only; `clamav` uses `expose:` only. |
| **Input & Env Validation** | Zod + `class-validator` | `validateBackendEnv()` fails fast on bad config; global `ValidationPipe({ whitelist: true, transform: true })` strips unknown fields. |
| **Test Endpoint Guard** | Environment check | `POST /api/notifications/test` returns `403 Forbidden` when `NODE_ENV=production`. |
| **Secrets Hygiene** | `.env` excluded from Git & Docker | `.env` is listed in both `.gitignore` and `.dockerignore`; `.env.example` holds placeholders only. |

### Planned Hardening (Auth Service & Production Deployment)

- **JWT Authentication & IDOR Prevention (Part 3):**
  - Enforce `JwtAuthGuard` (`Authorization: Bearer <accessToken>`) on `/api/notifications/*` and `/api/media/*`.
  - Remove client-supplied `userId` from query/body parameters and derive it exclusively from the verified JWT payload (`@CurrentUser()`).
  - Scope single-record mutations (`PATCH /api/notifications/:id/read`) by `{ id, userId: currentUser.id }`.
  - Verify JWT on Socket.IO handshake and auto-join `user:<jwtUserId>:notifications` so users cannot subscribe to another user's alerts.
  - Role-Based Access Control (`@Roles(ADMIN | STAFF | CUSTOMER)`) for movie/venue management, poster/banner/trailer uploads, and ticket QR check-in.
- **Production Infrastructure Hardening:**
  - Replace host `ports:` on internal services (`postgres`, `redis`, `rabbitmq`, `minio`, `clamav`) with Docker `expose:` behind a reverse proxy (HTTPS/TLS).
  - Restrict HTTP & WebSocket CORS origins from `*` / `true` to the exact frontend domain.
  - Disable Swagger `/docs` when `NODE_ENV === 'production'`.
  - Run production Docker images as non-root (`USER node`) and pin `minio/minio` to a fixed release tag instead of `latest`.
  - Enable Redis-backed sliding-window rate limiting in `RateLimitGuard` (`libs/infrastructure/cache`) for login, verification, presign, and seat-hold endpoints.
  - Replace Mailpit with a production SMTP provider (e.g., Resend, SES, Brevo) via `SMTP_*` env vars.
  - Replace remaining dev credentials (`RABBITMQ_PASSWORD`, `MINIO_ROOT_PASSWORD`) with strong random secrets per environment.
