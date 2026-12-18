import { NextResponse } from "next/server";
import database from "../../../../infra/database.js";

export const dynamic = "force-dynamic";

const DATABASE_STATUS_QUERY = `
  SELECT
    current_setting('server_version') AS version,
    current_setting('max_connections')::int AS max_connections,
    (
      SELECT count(*)::int
      FROM pg_stat_activity
      WHERE datname = $1
    ) AS opened_connections;
`;

export async function GET() {
  const updatedAt = new Date().toISOString();

  try {
    const result = await database.query({
      text: DATABASE_STATUS_QUERY,
      values: [database.getDatabaseName()],
    });

    const row = result.rows[0];

    if (
      !row ||
      typeof row.version !== "string" ||
      !Number.isInteger(row.max_connections) ||
      !Number.isInteger(row.opened_connections)
    ) {
      throw new Error(
        "Resposta inesperada ao consultar métricas do PostgreSQL.",
      );
    }

    return NextResponse.json(
      {
        updated_at: updatedAt,
        dependencies: {
          database: {
            version: row.version,
            max_connections: row.max_connections,
            opened_connections: row.opened_connections,
          },
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Falha ao consultar o status da aplicação:", error);

    return NextResponse.json(
      {
        error: "Não foi possível consultar o status do serviço.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
