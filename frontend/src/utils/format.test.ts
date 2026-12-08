import { describe, expect, it } from "vitest";

import { formatCurrency, formatDecimal, formatNumber } from "./format";

describe("formatNumber", () => {
  it("groups digits", () => {
    expect(formatNumber(1234567)).toBe("1,234,567");
  });

  it("accepts numeric strings from the API", () => {
    expect(formatNumber("2500.5")).toBe("2,500.5");
  });

  it("falls back to zero on garbage", () => {
    expect(formatNumber("not-a-number")).toBe("0");
  });
});

describe("formatDecimal", () => {
  it("always shows two decimals", () => {
    expect(formatDecimal("99")).toBe("99.00");
  });

  it("rounds to two decimals", () => {
    expect(formatDecimal(1.239)).toBe("1.24");
  });

  it("falls back to zero on garbage", () => {
    expect(formatDecimal("x")).toBe("0.00");
  });
});

describe("formatCurrency", () => {
  it("contains the THB amount", () => {
    const result = formatCurrency(1000);

    expect(result).toContain("1,000.00");
  });

  it("treats invalid input as zero", () => {
    expect(formatCurrency("oops")).toContain("0.00");
  });
});
