import { describe, it, expect } from "vitest";
import { keywords, maxPrice, templateAnswer } from "@/lib/assistant";

describe("assistant helpers", () => {
  it("extracts keywords", () => {
    expect(keywords("Do you have wireless headphones?")).toEqual(["wireless", "headphone"]);
  });
  it("reads a price limit", () => {
    expect(maxPrice("a shirt under $30")).toBe(3000);
    expect(maxPrice("a shirt")).toBeNull();
  });
  it("builds an answer from products", () => {
    const text = templateAnswer([{ id: 1, name: "Yoga Mat", category: "sports", seller: "Urban Threads", price_cents: 2999, stock: 3 }]);
    expect(text).toContain("Yoga Mat");
    expect(text).toContain("$29.99");
    expect(templateAnswer([])).toContain("couldn't find");
  });
});
