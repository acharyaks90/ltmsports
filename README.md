
# LTM Sports

An anonymous-first ecommerce application built with Next.js App Router, React, Tailwind CSS, Drizzle ORM, and SQLite. Products, variants, inventory, recommendation collections, carts, orders, and admin sessions are stored in SQLite.

The visual direction originated in the Figma recommendation-widget prototype linked in [ATTRIBUTIONS.md](ATTRIBUTIONS.md). The application is now backend-driven and does not include customer accounts.

See [Architecture](docs/ARCHITECTURE.md) for system diagrams, request flows, data ownership, security boundaries, and deployment constraints. A migration plan for a standalone commerce core plus a separate agent orchestration package is documented in [docs/STANDALONE_ARCHITECTURE.md](docs/STANDALONE_ARCHITECTURE.md).

## Requirements

- Node.js 20.9 or newer
- pnpm 11
- A persistent local filesystem for SQLite

This local-file SQLite setup is intended for one persistent Node server or container. Do not deploy the database file to an ephemeral serverless filesystem.

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open `http://localhost:3000`. Configure an admin password of at least 12 characters in `.env.local`, then use `http://localhost:3000/admin/login` for catalog administration.

## Local Shopping Assistant

The storefront includes a read-only Gear Guide AI powered by local Ollama. The assistant uses native Ollama tool calls to search the same SQLite catalog as the storefront. Product cards are rendered from authoritative structured data rather than parsed model prose.

The AI layer is being split into a standalone orchestrator package so it can later evolve into LangChain/LangGraph-based supervisor, sales, recommendation, and delivery agents without changing the storefront runtime.

Install and start Ollama, then use a model that supports tools:

```bash
ollama serve
ollama pull gemma4
ollama list
```

Configure the model in `.env.local`:

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=gemma4:latest
```

Restart `pnpm dev` after changing environment values. The assistant asks clarification questions, searches active in-stock products, respects INR budgets, and links to product pages. It cannot write to the cart or perform checkout; customers select a variant and use the normal product page for those operations.

The API limits conversation size, tool iterations, request duration, and request frequency. Chat history is retained only in browser `sessionStorage` and can be cleared from the panel. If Ollama is unavailable, the chat displays a recoverable local-service error.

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
  