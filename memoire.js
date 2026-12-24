import { CONFIG } from "./config.js";

function readAll() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function writeAll(data) {
  localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
}

export function getHistory(personaId = "sae") {
  const all = readAll();
  const list = all[personaId];
  return Array.isArray(list) ? list : [];
}

export function appendTurn(personaId, { user, assistant, imageUrl = null }) {
  const all = readAll();
  const list = Array.isArray(all[personaId]) ? all[personaId] : [];

  list.push({
    user,
    assistant,
    imageUrl,
    timestamp: Date.now(),
  });

  all[personaId] = list.slice(-CONFIG.MAX_HISTORY);
  writeAll(all);
  return all[personaId];
}

export function clearHistory(personaId) {
  const all = readAll();
  delete all[personaId];
  writeAll(all);
}

export function formatHistoryForPrompt(personaId, limit = 6) {
  const list = getHistory(personaId).slice(-limit);
  if (!list.length) return "";
  return list
    .map(
      (turn, i) =>
        `Tour ${i + 1}\nUtilisateur: ${turn.user}\nAssistant: ${turn.assistant}`
    )
    .join("\n\n");
}
