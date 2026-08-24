# Standalone commerce + agent architecture

## Goal

Split the current monolithic Next.js storefront into two reusable layers:

1. A commerce core package that owns product catalog access, inventory-aware domain services, and shared DTOs.
2. An agent orchestrator package that can later evolve into LangChain/LangGraph-based multi-agent workflows for sales, recommendation, delivery, and supervisor roles.

## Proposed structure

```text
packages/
  commerce-core/
    src/
      catalog.ts
      types.ts
      index.ts
  agent-orchestrator/
    src/
      index.ts
```

## Boundary rules

- The storefront app should depend on commerce-core for catalog lookups and domain contracts.
- The AI layer should depend on commerce-core for authoritative product facts.
- The orchestrator package should remain agnostic to the web framework and should only define agent graph contracts and routing logic.
- The Next.js app can later expose a thin API endpoint that calls the agent orchestrator with catalog context.

## Migration path

1. Introduce the new packages and keep the existing Next.js app functional.
2. Move shared DTOs and catalog service contracts into commerce-core.
3. Replace the current direct Ollama tool loop with an orchestrator entrypoint that can route to specialized agents.
4. Add LangChain/LangGraph adapters behind the same contract once the multi-agent runtime is ready.

## Recommended next steps

- Create a thin HTTP adapter in the orchestrator package for LangGraph-style graph execution.
- Define agent state schemas for user intent, cart context, and catalog facts.
- Keep the storefront UI unchanged while switching the assistant API to the new orchestrator service.
