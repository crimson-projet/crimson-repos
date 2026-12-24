import { CONFIG } from "./config.js";
import { getSystemPrompt, PERSONAS } from "./personnalite.js";
import {
  getHistory,
  appendTurn,
  clearHistory,
  formatHistoryForPrompt,
} from "./memoire.js";
import {
  sendTextPrompt,
  analyzeImageUrl,
  searchWebProxy,
} from "./api.js";
import { createUI } from "./ui.js";

const WEB_TRIGGERS = [
  "cherche",
  "recherche",
  "prix",
  "date",
  "actualité",
  "actuel",
  "vérifie",
  "identifie",
  "marque",
  "modèle",
  "qui est",
  "c'est quoi",
];

function shouldSearchWeb(prompt, hasImage) {
  const lower = prompt.toLowerCase();
  if (WEB_TRIGGERS.some((w) => lower.includes(w))) return true;
  return hasImage && /identifie|nom|marque|modèle|produit|lieu|info/i.test(prompt);
}

function getSavedPersona() {
  const saved = localStorage.getItem(CONFIG.PERSONA_KEY);
  return saved && PERSONAS[saved] ? saved : "sae";
}

function init() {
  const ui = createUI(document);
  let currentPersona = getSavedPersona();

  ui.renderPersonas(currentPersona);
  ui.renderHistory(getHistory(currentPersona));

  ui.personaSelectEl?.addEventListener("change", (e) => {
    currentPersona = e.target.value;
    localStorage.setItem(CONFIG.PERSONA_KEY, currentPersona);
    ui.setError("");
    ui.renderHistory(getHistory(currentPersona));
  });

  ui.clearBtnEl?.addEventListener("click", () => {
    clearHistory(currentPersona);
    ui.setError("");
    ui.renderHistory([]);
  });

  ui.formEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    ui.setError("");

    const { prompt, imageUrl } = ui.getFormValues();
    if (!prompt && !imageUrl) {
      ui.setError("Entre un message ou une URL d'image.");
      return;
    }

    const userPrompt =
      prompt || "Analyse cette image et donne les informations clés.";
    const validImageUrl = imageUrl || null;

    ui.addBubble("user", userPrompt, validImageUrl);
    ui.clearInputs();
    ui.setLoading(true);

    try {
      let imageContext = "";
      if (validImageUrl) {
        const desc = await analyzeImageUrl(validImageUrl);
        if (desc) {
          imageContext = `\n[ANALYSE IMAGE]\n${desc}\n`;
        }
      }

      let webContext = "";
      if (shouldSearchWeb(userPrompt, Boolean(validImageUrl))) {
        const webText = await searchWebProxy(`${userPrompt} ${imageContext}`.trim());
        if (webText) {
          webContext = `\n[SOURCES WEB]\n${webText}\n`;
        }
      }

      const historyBlock = formatHistoryForPrompt(currentPersona, 6);
      const fullPrompt = [
        `[SYSTEM]\n${getSystemPrompt(currentPersona)}`,
        historyBlock ? `[HISTORIQUE]\n${historyBlock}` : "",
        imageContext,
        webContext,
        `[QUESTION]\n${userPrompt}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const answer = await sendTextPrompt(fullPrompt);

      appendTurn(currentPersona, {
        user: userPrompt,
        assistant: answer,
        imageUrl: validImageUrl,
      });

      ui.addBubble("assistant", answer);
    } catch (err) {
      const msg =
        err?.name === "AbortError"
          ? "Délai dépassé : l'API n'a pas répondu à temps."
          : err?.message || "Erreur inconnue.";
      ui.setError(msg);
    } finally {
      ui.setLoading(false);
    }
  });
}

init();
