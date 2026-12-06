import ConfettiBurst from "./components/ConfettiBurst";

export const dynamic = "force-dynamic";

const TABNEWS_CONTENTS_API_URL =
  "https://www.tabnews.com.br/api/v1/contents?page=1&per_page=1&strategy=new";
const TABNEWS_OFFICIAL_URL = "https://www.tabnews.com.br/";
const API_TIMEOUT_MS = 5000;

async function getTabNewsTotalContents() {
  try {
    const response = await fetch(TABNEWS_CONTENTS_API_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(
        `API pública do TabNews respondeu com status ${response.status}`
      );
    }

    const totalHeader = response.headers.get("x-pagination-total-rows")?.trim();
    await response.body?.cancel();

    if (!totalHeader || !/^\d+$/.test(totalHeader)) {
      throw new Error(
        `Cabeçalho x-pagination-total-rows inválido: "${totalHeader ?? ""}"`
      );
    }

    const total = Number(totalHeader);

    if (!Number.isSafeInteger(total)) {
      throw new Error(`Valor fora do intervalo seguro: "${totalHeader}"`);
    }

    return total;
  } catch (error) {
    console.error("Falha ao consultar total de conteúdos do TabNews:", error);
    return null;
  }
}

export default async function Home() {
  const totalContents = await getTabNewsTotalContents();
  const formattedTotal =
    totalContents !== null
      ? new Intl.NumberFormat("pt-BR").format(totalContents)
      : null;

  return (
    <main className="page">
      <ConfettiBurst />

      <section className="card" aria-labelledby="page-title">
        <span className="badge">TabNews</span>

        <h1 id="page-title" className="title">
          Em Construção
        </h1>

        <p className="description">
          Estamos neste exato momento reconstruindo o TabNews, um lugar na
          internet para quem trabalha com tecnologia e precisa consumir
          conteúdos com valor concreto.
        </p>

        <div className="metricBox" aria-live="polite">
          <p className="metricLabel">
            Total de conteúdos publicados no TabNews
          </p>
          {formattedTotal !== null ? (
            <p className="metricValue">{formattedTotal}</p>
          ) : (
            <p className="metricFallback">
              Não foi possível consultar o total no momento.
            </p>
          )}
        </div>

        <a
          className="officialLink"
          href={TABNEWS_OFFICIAL_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Acessar o site oficial do TabNews
        </a>
      </section>
    </main>
  );
}
