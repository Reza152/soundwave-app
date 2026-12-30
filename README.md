# Soundwave — Full-Stack Music Streaming MVP

Soundwave is a learning-focused music streaming web application. It includes a React frontend, Express REST API, PostgreSQL database, Prisma ORM, JWT authentication, user playlists, favorites, an admin upload endpoint, and Docker Compose deployment.

> Soundwave is an independent demo project and is not affiliated with Spotify. Only upload audio that you own or are licensed to distribute. The seeded catalog contains fictional track metadata and no copyrighted audio files.

## Features

- Register, login, and current-user endpoint (JWT + bcrypt)
- Browse/search songs, artists, and albums
- HTML5 audio player with play/pause, next/previous, seek, and volume
- Favorites and personal playlists
- Admin-only track upload (MP3/WAV/OGG/MP4 audio MIME types; 25 MB limit)
- PostgreSQL relational schema managed by Prisma
- Docker Compose stack: Nginx frontend, Express API, PostgreSQL
- Health endpoint at `/api/health`

## Architecture

```text
Browser -> Nginx (port 80)
             |-- /       -> React static build
             |-- /api/*  -> Express API (port 4000)
             `-- /uploads/* -> Express audio uploads
                                  |
                                  `-> PostgreSQL (port 5432, internal network)
```

## Run locally without Docker

Requirements: Node.js 20+ (22 recommended), npm, and PostgreSQL 15+.

1. Start PostgreSQL and create a database/user, or use a local PostgreSQL installation.
2. Backend setup:

   ```bash
   cd backend
   cp .env.example .env
   # Edit DATABASE_URL and JWT_SECRET in .env
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run db:seed
   npm run dev
   ```

3. In a second terminal, frontend setup:

   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

4. Open `http://localhost:5173`. The API listens on `http://localhost:4000`.

Demo admin credentials (development only):

- Email: `admin@soundwave.local`
- Password: `SoundwaveDemo123!`

Change or remove this account before a public deployment. The seed script creates fictional artists and track metadata; it does not bundle audio.

## Run with Docker Compose

From the repository root:

```bash
cp .env.example .env
# Edit .env and set strong unique POSTGRES_PASSWORD and JWT_SECRET values
docker compose up -d --build
```

Open `http://localhost`. Check service status and logs:

```bash
docker compose ps
docker compose logs -f backend
docker compose logs -f db
```

The backend container runs `prisma migrate deploy` on startup. The database and uploaded audio are persisted in named Docker volumes (`postgres_data` and `audio_uploads`).

Seed the demo catalog/admin once after the stack is healthy:

```bash
docker compose exec backend node prisma/seed.js
```

Stop the stack without deleting data:

```bash
docker compose down
```

Delete all persistent data (DESTRUCTIVE):

```bash
docker compose down -v
```

## API overview

Base URL locally: `http://localhost:4000/api` (health check: `GET http://localhost:4000/api/health`)

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| GET | `/health` (outside `/api`) | No | API health |
| POST | `/auth/register` | No | Create user |
| POST | `/auth/login` | No | Login and receive JWT |
| GET | `/auth/me` | Yes | Current user |
| GET | `/songs?q=` | No | Browse/search tracks |
| GET | `/artists` | No | Browse artists |
| GET | `/albums` | No | Browse albums |
| POST | `/songs/:id/play` | No | Increment play count |
| GET | `/favorites` | Yes | List favorites |
| POST | `/favorites/:songId` | Yes | Add favorite |
| DELETE | `/favorites/:songId` | Yes | Remove favorite |
| GET | `/playlists` | Yes | List own playlists |
| POST | `/playlists` | Yes | Create playlist |
| POST | `/playlists/:id/songs/:songId` | Yes | Add track to playlist |
| DELETE | `/playlists/:id` | Yes | Delete own playlist |
| POST | `/admin/songs` | Admin | Upload/create track (multipart form) |

For protected endpoints, send `Authorization: Bearer <token>`. The admin upload form fields are `title`, `artistName`, optional `albumTitle`, `genre`, `coverUrl`, and optional file field `audio`.

## DevOps learning path

1. **Local runtime:** run frontend, API, and PostgreSQL separately; inspect ports and environment variables.
2. **Linux:** deploy to an Ubuntu VM, create a non-root deploy user, configure SSH keys, UFW, and systemd/Docker.
3. **Docker:** build images, inspect layers, networks, health checks, volumes, logs, and restart behavior.
4. **Networking:** understand browser -> Nginx -> API -> PostgreSQL flows; expose only 80/443 publicly, never PostgreSQL.
5. **Reverse proxy/TLS:** configure DNS, HTTPS certificates, request size limits, and secure headers.
6. **CI/CD:** build/test images in Jenkins, tag images by Git commit, deploy only after successful checks, and keep secrets outside Git.
7. **AWS:** provision network and compute with Terraform; store production audio in S3; use managed PostgreSQL only after understanding its cost.
8. **Observability:** add Prometheus metrics, node exporter, Grafana dashboards, centralized logs, and alerts.
9. **Operations:** practice backups/restore, migrations, rollback, resource limits, vulnerability scans, and incident troubleshooting.

## Production hardening checklist

This is a portfolio MVP, not a production-grade commercial streaming service. Before public use: use HTTPS; rotate secrets; disable or change demo admin credentials; add rate limiting, request validation, secure headers, email verification/password reset, upload malware/content validation, object storage/CDN, database backups, observability, and automated tests. Do not expose port 5432 publicly. Add authorization and audit logging for every admin operation.

## Project structure

```text
soundwave/
├── backend/
│   ├── prisma/        # PostgreSQL schema and seed
│   ├── src/           # Express API, routes, auth middleware
│   └── Dockerfile
├── frontend/
│   ├── src/           # React UI and player
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```
