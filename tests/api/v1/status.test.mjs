import { describe, expect, inject, it } from "vitest";

const REQUEST_TIMEOUT_MS = 10_000;
const CLOCK_SKEW_TOLERANCE_MS = 5_000;

describe("GET /api/v1/status", () => {
  const baseUrl = inject("baseUrl");

  it("retorna 200 com data/hora atual e métricas reais do PostgreSQL", async () => {
    const beforeRequestMs = Date.now();
    const response = await fetch(`${baseUrl}/api/v1/status`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const afterRequestMs = Date.now();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toContain("no-store");

    const body = await response.json();

    expect(typeof body.updated_at).toBe("string");
    const parsedUpdatedAt = new Date(body.updated_at);
    expect(parsedUpdatedAt.toISOString()).toBe(body.updated_at);
    expect(parsedUpdatedAt.getTime()).toBeGreaterThanOrEqual(
      beforeRequestMs - CLOCK_SKEW_TOLERANCE_MS,
    );
    expect(parsedUpdatedAt.getTime()).toBeLessThanOrEqual(
      afterRequestMs + CLOCK_SKEW_TOLERANCE_MS,
    );

    const database = body.dependencies?.database;
    expect(database).toBeDefined();
    expect(database.version).toBe("19.0");
    expect(Number.isInteger(database.max_connections)).toBe(true);
    expect(database.max_connections).toBeGreaterThan(0);
    expect(database.max_connections).toBe(100);
    expect(database.opened_connections).toBe(1);
  });

  it("não vaza conexões nem reutiliza resposta em cache em requisições subsequentes", async () => {
    const firstResponse = await fetch(`${baseUrl}/api/v1/status`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    expect(firstResponse.status).toBe(200);
    const firstBody = await firstResponse.json();

    const secondResponse = await fetch(`${baseUrl}/api/v1/status`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    expect(secondResponse.status).toBe(200);
    const secondBody = await secondResponse.json();

    expect(Date.parse(secondBody.updated_at)).toBeGreaterThanOrEqual(
      Date.parse(firstBody.updated_at),
    );
    expect(secondBody.dependencies.database.opened_connections).toBe(1);
  });

  it("retorna 405 para método HTTP não permitido", async () => {
    const response = await fetch(`${baseUrl}/api/v1/status`, {
      method: "POST",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    expect(response.status).toBe(405);
    await response.body?.cancel();
  });
});
