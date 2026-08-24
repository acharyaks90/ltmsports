export interface AgentNode {
  id: string;
  name: string;
  description: string;
}

export interface AgentGraph {
  supervisor: AgentNode;
  workers: AgentNode[];
}

export interface AgentDecision {
  primaryAgentId: "sales" | "recommendation" | "delivery";
  reasoning: string;
}

export interface AgentRequestContext {
  userInput: string;
  catalogContext?: string;
}

export function createAgentGraph(): AgentGraph {
  return {
    supervisor: {
      id: "supervisor",
      name: "Supervisor",
      description: "Routes customer intent to the right specialist agent.",
    },
    workers: [
      { id: "sales", name: "Sales Agent", description: "Handles product discovery and upsell guidance." },
      { id: "recommendation", name: "Recommendation Agent", description: "Curates product bundles and alternatives." },
      { id: "delivery", name: "Delivery Agent", description: "Answers shipping and order-status questions." },
    ],
  };
}

export function routeUserRequest(userInput: string): AgentDecision {
  const normalized = userInput.toLowerCase();

  if (/shoe|shoes|running|budget|under|buy|product|search|gear|kit/.test(normalized)) {
    return {
      primaryAgentId: "sales",
      reasoning: "The request is focused on product discovery and purchase guidance, so the sales agent should handle it.",
    };
  }

  if (/bundle|alternative|compare|recommend|suggest|setup|combo|best/.test(normalized)) {
    return {
      primaryAgentId: "recommendation",
      reasoning: "The request centers on recommendation and comparison, so the recommendation agent should handle it.",
    };
  }

  return {
    primaryAgentId: "delivery",
    reasoning: "The request looks like delivery or order-status support, so the delivery agent should handle it.",
  };
}
