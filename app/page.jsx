import { Suspense } from "react";
import ConfettiBurst from "./components/ConfettiBurst";

export const dynamic = "force-dynamic";

const TABNEWS_CONTENTS_API_URL =
  "https://www.tabnews.com.br/api/v1/contents?page=1&per_page=1&strategy=new";
const TABNEWS_OFFICIAL_URL = "https://www.tabnews.com.br/";
const API_TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 60_000;
const DIGITS_ONLY_REGEX = /^\d+$/;
const NUMBER_FORMATTER = new Intl.NumberFormat("pt-BR");

let cachedTotal = null;
let cachedExpiresAt = 0;
let inFlightTotalPromise = null;

async function fetchTabNewsTotalContents() {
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
        `API pública do TabNews respondeu com status ${response.status}`,
      );
    }

    const totalHeader = response.headers.get("x-pagination-total-rows")?.trim();
    await response.body?.cancel();

    if (!totalHeader || !DIGITS_ONLY_REGEX.test(totalHeader)) {
      throw new Error(
        `Cabeçalho x-pagination-total-rows inválido: "${totalHeader ?? ""}"`,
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

async function getTabNewsTotalContents() {
  const now = Date.now();

  if (cachedTotal !== null && now < cachedExpiresAt) {
    return cachedTotal;
  }

  if (!inFlightTotalPromise) {
    inFlightTotalPromise = fetchTabNewsTotalContents()
      .then((total) => {
        if (total !== null) {
          cachedTotal = total;
          cachedExpiresAt = Date.now() + CACHE_TTL_MS;
        }
        return total;
      })
      .finally(() => {
        inFlightTotalPromise = null;
      });
  }

  return inFlightTotalPromise;
}

const metricFallbackSkeleton = (
  <p
    className="metricSkeleton"
    role="status"
    aria-label="Carregando total de conteúdos"
  >
    <span className="metricSkeletonBar" aria-hidden="true" />
  </p>
);

async function TabNewsTotalMetric() {
  const totalContents = await getTabNewsTotalContents();

  if (totalContents === null) {
    return (
      <p className="metricFallback">
        Não foi possível consultar o total no momento.
      </p>
    );
  }

  return (
    <p className="metricValue">{NUMBER_FORMATTER.format(totalContents)}</p>
  );
}

export default function Home() {
  return (
    <main className="page">
      <ConfettiBurst />

      <section className="card" aria-labelledby="page-title">
        <span className="badge">TabNews</span>

        <h1 id="page-title" className="title">
          Home quebrada (teste de CI)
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
          <Suspense fallback={metricFallbackSkeleton}>
            <TabNewsTotalMetric />
          </Suspense>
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
