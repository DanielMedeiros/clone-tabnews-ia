import { describe, expect, it, vi } from "vitest";

const unusedVariableForCiCheck = "nao-usada";

describe("Validação temporária dos checks de CI", () => {
  it("bloqueia uso de mock via ESLint e falha por expect nunca executado no Vitest", () => {
    vi.fn();

    const items = [];
    items.forEach(() => {
      expect(true).toBe(true);
    });
  });
});
