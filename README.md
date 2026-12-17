
# LTM Sports

An anonymous-first ecommerce application built with Next.js App Router, React, Tailwind CSS, Drizzle ORM, and SQLite. Products, variants, inventory, recommendation collections, carts, orders, and admin sessions are stored in SQLite.

The visual direction originated in the Figma recommendation-widget prototype linked in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). The application is now backend-driven and does not include customer accounts.

See [Architecture](docs/ARCHITECTURE.md) for system diagrams, request flows, data ownership, security boundaries, and deployment constraints. A migration plan for a standalone commerce core plus a separate agent orchestration package is documented in [docs/STANDALONE_ARCHITECTURE.md](docs/STANDALONE_ARCHITECTURE.md).

## Requirements

- Node.js 20.9 or newer
- pnpm 11
- A persistent local filesystem for SQLite

This local-file SQLite setup is intended for one persistent Node server or container. Do not deploy the database file to an ephemeral serverless filesystem.

## Run both apps locally (Windows PowerShell)

The storefront and Python agent are separate apps. Start the Python agent first, then start
the storefront in a second terminal. These commands assume both folders are siblings under
the same workspace folder.

### 1. Start the Python agent

In the first terminal, from the workspace folder:

```powershell
cd .\ltmsportsagent
if (-not (Test-Path .venv)) { python -m venv .venv }
.\.venv\Scripts\Activate.ps1
python -m pip install -e .
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Add your Groq key to `.env` and save it:

```env
GROQ_API_KEY=your-groq-api-key
```

Then start the API server in this terminal:

```powershell
python -m shopnow_agent.server
```

Keep it running. The API docs are at `http://127.0.0.1:8000/docs`.

### 2. Start the Next.js storefront

Open a second terminal in the workspace folder:

```powershell
cd .\ltmsports
pnpm install
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open `http://localhost:3000`. The `.env.example` sets `PYTHON_AGENT_URL` to the local agent
address. Set an admin password of at least 12 characters in `.env.local` before using
`http://localhost:3000/admin/login`.

The storefront's Gear Guide calls the Python agent's `/v1/agent/chat` endpoint, which uses
Groq and requires `GROQ_API_KEY` in the agent's `.env`. You do not need to start Ollama for
this storefront chat flow. The Python agent's separate `/v1/agent/run` endpoint uses Ollama.

## Local Shopping Assistant

The read-only Gear Guide asks the Python agent for model responses and executes catalog tools
against the storefront's SQLite database. Product cards come from structured catalog data.
It can recommend products, but cannot modify the cart or perform checkout.

The API limits conversation size, tool iterations, request duration, and request frequency. Chat
history is retained only in browser `sessionStorage` and can be cleared from the panel. If the
Python agent or Groq is unavailable, the chat displays a recoverable service error.

## Commands

```bash
pnpm dev          # development server
pnpm build        # production build
pnpm start        # production server
pnpm lint         # maintained source lint
pnpm typecheck    # strict TypeScript check
pnpm test         # Vitest suite
pnpm db:generate  # generate a migration from the Drizzle schema
pnpm db:migrate   # apply committed migrations
pnpm db:seed      # idempotently seed the catalog and collections
```

## Anonymous Sessions

The first cart mutation creates a random HttpOnly cookie and stores only its SHA-256 hash in SQLite. Active carts expire after 30 days. Clearing the browser cookie removes access to that cart.

Checkout requires signing in, collects contact and delivery details, then routes through a dummy Razorpay payment step (test mode; no real charges, no card details collected) before creating a confirmed order tied to the account. Product prices and stock are re-read inside one SQLite transaction. The order confirmation URL contains a separate high-entropy token; only its hash is stored.

## Administration

Admin access is separate from customer sessions. A valid password creates an eight-hour, revocable, server-stored admin session with a Strict HttpOnly cookie. Admin product creation and editing revalidate storefront catalog routes. Existing multi-variant products retain their seeded variants; newly created products start with one default variant.

## Persistence and Backups

The default database is `data/ltm-sports.db`. SQLite WAL and foreign keys are enabled. Back up the database while the app is stopped, or use SQLite's online backup tooling. Restore by replacing the database file while the server is stopped.

The database path and all secrets are ignored by Git. Migrations and deterministic seed code are committed.

## Deployment (Docker Compose)

This app needs a persistent process (not serverless): it writes to a local SQLite file and depends
on a sibling Python agent service and a local/self-hosted Ollama server. `docker-compose.yml`
orchestrates all three (`web`, `python-agent`, `ollama`) and assumes the `python-agent` project
lives at `../python-agent` relative to this repo.

```bash
cp .env.example .env   # set ADMIN_PASSWORD and any other secrets
docker compose build
docker compose up -d
docker exec -it $(docker compose ps -q ollama) ollama pull gemma4:latest
docker exec -it $(docker compose ps -q ollama) ollama pull nomic-embed-text
```

Apply Drizzle migrations against the running `web` container's mounted volume before first use:

```bash
DATABASE_PATH=./data/ltm-sports.db pnpm db:migrate
DATABASE_PATH=./data/ltm-sports.db pnpm db:seed   # optional
```

(`drizzle-kit` is a devDependency and isn't bundled into the production image, so migrations are
run from the host, or a one-off container built from the `deps`/`builder` stage, against the same
`web-data` volume mount.)
  