import { describe, expect, it } from "vitest";

import { messages } from "./messages";

describe("translation dictionaries", () => {
  it("Thai has exactly the same keys as English", () => {
    expect(Object.keys(messages.th).sort()).toEqual(
      Object.keys(messages.en).sort()
    );
  });

  it("no translation value is empty", () => {
    for (const language of ["en", "th"] as const) {
      for (const [key, value] of Object.entries(messages[language])) {
        expect(value.trim(), `${language}.${key} is empty`).not.toBe("");
      }
    }
  });

  it("placeholders match between languages", () => {
    const placeholders = (value: string) =>
      [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

    for (const key of Object.keys(messages.en) as (keyof typeof messages.en)[]) {
      expect(placeholders(messages.th[key]), key).toEqual(
        placeholders(messages.en[key])
      );
    }
  });
});
