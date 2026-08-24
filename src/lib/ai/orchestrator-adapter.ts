import { routeUserRequest } from "@/../packages/agent-orchestrator/src/index";

export interface OrchestratorAdapterResponse {
  primaryAgentId: "sales" | "recommendation" | "delivery";
  reasoning: string;
}

export function getAgentRoute(userInput: string): OrchestratorAdapterResponse {
  return routeUserRequest(userInput);
}
