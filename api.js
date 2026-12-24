import { CONFIG } from "./config.js";

function withTimeout(timeoutMs = CONFIG.TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

function extractAnswer(data) {
  if (typeof data?.result?.answer === "string") return data.result.answer;
  if (typeof data?.result === "string") return data.result;
  if (typeof data?.answer === "string") return data.answer;
  return null;
}

export async function sendTextPrompt(prompt) {
  const { signal, clear } = withTimeout(60000);
  try {
    const res = await fetch(CONFIG.API_TEXT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
      signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} (texte)`);
    const data = await res.json();
    const answer = extractAnswer(data);
    if (!answer) throw new Error("Réponse IA vide ou invalide");
    return answer;
  } finally {
    clear();
  }
}

export async function analyzeImageUrl(imageUrl) {
  const { signal, clear } = withTimeout(60000);
  try {
    const url = new URL(CONFIG.API_IMG2PROMPT_URL);
    url.searchParams.set("imageUrl", imageUrl);
    url.searchParams.set("language", "fr");
    url.searchParams.set("model", "0");

    const res = await fetch(url.toString(), { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} (image)`);
    const data = await res.json();
    return (
      data?.prompt ||
      data?.result?.prompt ||
      (typeof data?.result === "string" ? data.result : null)
    );
  } finally {
    clear();
  }
}

export async function searchWebProxy(query) {
  if (!CONFIG.API_WEB_PROXY_URL) return null;
  const { signal, clear } = withTimeout(20000);
  try {
    const url = new URL(CONFIG.API_WEB_PROXY_URL);
    url.searchParams.set("q", query);
    const res = await fetch(url.toString(), { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} (web)`);
    const data = await res.json();
    return typeof data?.text === "string" ? data.text.slice(0, 12000) : null;
  } finally {
    clear();
  }
}
