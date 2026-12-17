import { describe, expect, inject, it } from "vitest";

const REQUEST_TIMEOUT_MS = 10_000;

describe("Rotas HTTP da aplicação", () => {
  const baseUrl = inject("baseUrl");

  it('GET / retorna 200 e exibe "Em Construção"', async () => {
    const response = await fetch(`${baseUrl}/`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const html = await response.text();
    expect(html).toMatch(/<h1[^>]*>\s*Em Construção\s*<\/h1>/);
  });

  it("GET em rota inexistente retorna 404", async () => {
    const response = await fetch(`${baseUrl}/rota-que-nao-existe`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    expect(response.status).toBe(404);
    await response.body?.cancel();
  });
});
