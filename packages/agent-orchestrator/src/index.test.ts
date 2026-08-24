import { describe, expect, it } from "vitest";

import { routeUserRequest } from "./index";

describe("routeUserRequest", () => {
  it("routes product discovery requests to the sales agent", () => {
    const decision = routeUserRequest("I need running shoes under 10k for marathon training");

    expect(decision.primaryAgentId).toBe("sales");
    expect(decision.reasoning).toContain("product discovery");
  });

  it("routes bundle or alternative requests to the recommendation agent", () => {
    const decision = routeUserRequest("Suggest a complete yoga setup and compare alternatives");

    expect(decision.primaryAgentId).toBe("recommendation");
    expect(decision.reasoning).toContain("recommendation");
  });
});
