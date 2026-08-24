# LTM Sports Architecture

## Overview

LTM Sports is a single Next.js application serving the storefront, anonymous checkout, administration, and a local AI shopping assistant. The application runs on the Node.js runtime and uses a persistent SQLite database through Drizzle ORM.

Customers do not create accounts. A random HttpOnly cookie identifies an anonymous session and its active cart. Administration uses a separate password-protected session. The AI assistant is read-only and can search the catalog, but it cannot modify carts, orders, or inventory.

## System Context

```mermaid
flowchart LR
    Customer[Anonymous customer]
    Admin[Store administrator]

    subgraph Browser[Web browser]
        StoreUI[Storefront and checkout]
        AdminUI[Admin interface]
        ChatUI[Gear Guide AI chat]
        SessionStorage[(Chat sessionStorage)]
    end

    subgraph App[Next.js Node application]
        Pages[App Router pages]
        Actions[Server actions]
        AssistantAPI[Assistant API]
        StoreServices[Catalog, cart, and order services]
        AdminServices[Admin auth and product services]
        Agent[Bounded shopping agent]
        Tools[Read-only catalog tools]
        ORM[Drizzle ORM]
    end

    Database[(SQLite database)]
    Ollama[Local Ollama service]

    Customer --> StoreUI
    Customer --> ChatUI
    Admin --> AdminUI
    ChatUI <--> SessionStorage

    StoreUI --> Pages
    StoreUI --> Actions
    AdminUI --> Pages
    AdminUI --> Actions
    ChatUI --> AssistantAPI

    Pages --> StoreServices
    Actions --> StoreServices
    Pages --> AdminServices
    Actions --> AdminServices
    AssistantAPI --> Agent
    Agent <--> Ollama
    Agent --> Tools
    Tools --> StoreServices

    StoreServices --> ORM
    AdminServices --> ORM
    ORM --> Database
```

## Application Layers

| Layer | Responsibility | Main locations |
| --- | --- | --- |
| Presentation | Server-rendered pages, interactive client components, forms, and product cards | `src/app`, `src/app/components` |
| Transport | Server actions and the validated assistant HTTP endpoint | `src/app/actions`, `src/app/api/assistant` |
| Domain services | Catalog queries, anonymous carts, checkout, orders, and admin product operations | `src/lib/store`, `src/lib/admin` |
| AI orchestration | System policy, bounded tool loop, Ollama transport, and read-only tools | `src/lib/ai` |
| Persistence | Drizzle schema, SQLite connection, migrations, and deterministic seed data | `src/lib/db`, `drizzle` |

All prices are stored as integer paise. Formatting into INR happens at presentation boundaries. The AI tool contract converts paise to explicit `price_inr` values for the model while returning authoritative paise values in structured product cards.

## Storefront And Checkout Flow

```mermaid
sequenceDiagram
    actor Customer
    participant Browser
    participant Action as Next.js server action
    participant Cart as Cart and order services
    participant DB as SQLite transaction

    Customer->>Browser: Select variant and quantity
    Browser->>Action: Add item
    Action->>Cart: Resolve or create anonymous session
    Cart->>DB: Validate product, variant, and stock
    DB-->>Cart: Current catalog values
    Cart->>DB: Create or update active cart item
    Action-->>Browser: Revalidated cart state

    Customer->>Browser: Submit guest delivery details
    Browser->>Action: Create guest order
    Action->>Cart: Validate checkout input and session
    Cart->>DB: Begin transaction
    DB->>DB: Re-read active cart, prices, and stock
    DB->>DB: Create order and item snapshots
    DB->>DB: Decrement variant inventory
    DB->>DB: Mark cart completed
    DB-->>Cart: Commit order and public token
    Action-->>Browser: Redirect to tokenized confirmation URL
```

Checkout is server-authoritative. Browser-supplied totals and prices are never trusted. Order items snapshot product details so order history remains stable if the catalog changes later. Only a SHA-256 hash of the high-entropy order lookup token is stored.

## Shopping Assistant Flow

```mermaid
sequenceDiagram
    actor Customer
    participant Chat as Chat component
    participant API as POST /api/assistant
    participant Agent as Shopping agent
    participant Ollama
    participant Tool as Catalog tool
    participant Catalog as Catalog service
    participant DB as SQLite

    Customer->>Chat: Describe activity, budget, or preference
    Chat->>API: Recent user and assistant messages
    API->>API: Check origin, size, schema, rate, and timeout
    API->>Agent: Run with maximum four tool steps
    Agent->>Ollama: Policy, conversation, and tool definitions
    Ollama-->>Agent: Tool call
    Agent->>Tool: Validate tool arguments
    Tool->>Catalog: Search active catalog
    Catalog->>DB: Query products, variants, and stock
    DB-->>Catalog: Current catalog rows
    Catalog-->>Tool: Product DTOs in paise
    Tool-->>Agent: Model facts in INR and structured cards
    Agent->>Ollama: Authoritative tool result
    Ollama-->>Agent: Concise plain-text answer
    Agent-->>API: Answer, product cards, and suggestions
    API-->>Chat: No-store JSON response
```

The generated prose is not the source of truth for product cards. Cards come directly from tool results returned by the catalog service. The endpoint accepts at most 16 messages, limits message and body sizes, applies an in-memory request limit, and aborts after 45 seconds. Browser chat history remains in `sessionStorage`; it is not persisted in SQLite.

## Data Model

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--o{ PRODUCT_VARIANTS : offers
    RECOMMENDATION_GROUPS ||--o{ RECOMMENDATION_GROUP_ITEMS : contains
    PRODUCTS ||--o{ RECOMMENDATION_GROUP_ITEMS : appears_in
    ANONYMOUS_SESSIONS ||--o{ CARTS : owns
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : selected_as
    ANONYMOUS_SESSIONS o|--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : snapshots
    PRODUCTS o|--o{ ORDER_ITEMS : references
    PRODUCT_VARIANTS o|--o{ ORDER_ITEMS : references
```

`admin_sessions` is intentionally independent from anonymous customer sessions. Recommendation groups may optionally reference a product or category as context; their item rows define ordered, curated products for home, product, and cart placements.

## Security Boundaries

- Anonymous and admin tokens are random, stored in HttpOnly cookies, and persisted only as SHA-256 hashes.
- Admin cookies use `SameSite=Strict`, are scoped to `/admin`, and expire after eight hours.
- Product prices, stock, cart ownership, and order totals are controlled on the server.
- Assistant requests are same-origin checked, schema validated, bounded, rate limited, and never cached.
- The assistant exposes only read-only catalog tools and is instructed not to request secrets or reveal hidden instructions.
- SQLite foreign keys, checks, uniqueness constraints, and checkout transactions protect data integrity.

The in-memory assistant rate limiter is process-local. A multi-instance production deployment should replace it with a shared limiter such as Redis. The current local SQLite design also assumes one persistent Node server or container.

## Deployment Topology

```mermaid
flowchart TB
    Browser[Customer or admin browser]

    subgraph Host[Persistent application host]
        Next[Next.js Node process]
        DB[(data/ltm-sports.db)]
        Ollama[Ollama process]
        Model[(Local model files)]
    end

    Browser -->|HTTP or HTTPS| Next
    Next -->|Drizzle and better-sqlite3| DB
    Next -->|HTTP on 127.0.0.1:11434| Ollama
    Ollama --> Model
```

The host must preserve the SQLite file between deployments and make Ollama reachable from the Next.js server. SQLite WAL mode, foreign keys, and a busy timeout are enabled when the connection opens. Back up the database while the application is stopped or use SQLite online backup tooling.

## Key Decisions And Limits

- One Next.js codebase keeps page rendering and backend rules close while the product is small.
- SQLite is appropriate for a single persistent host and current write volume; it is not suitable for an ephemeral or horizontally scaled serverless deployment.
- Direct Ollama integration avoids a second service today. A later LangChain or LangGraph service can replace the agent orchestration without changing the catalog database or storefront contracts.
- Checkout requires a signed-in account and runs through a dummy Razorpay payment step (test mode, no real charges) before the order is created.
- There are no customer accounts, saved profiles, cross-device carts, or durable AI conversation history.

## Operational Commands

```bash
pnpm db:migrate  # apply committed database migrations
pnpm db:seed     # idempotently seed catalog data
pnpm dev         # run the development server
pnpm test        # run unit tests
pnpm build       # create a production build
```

Ollama must be running for the shopping assistant, but the rest of the storefront continues to use SQLite directly when Ollama is unavailable.