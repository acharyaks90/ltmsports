import { describe, expect, it } from "vitest";

import { formatPrice } from "./format";

describe("formatPrice", () => {
  it("formats paise as whole Indian rupees", () => {
    expect(formatPrice(899_500)).toContain("8,995");
  });

  it("does not expose minor units in storefront prices", () => {
    expect(formatPrice(59_900)).not.toContain(".00");
  });

  it("formats a zero-value delivery charge", () => {
    expect(formatPrice(0)).toContain("0");
  });
});
