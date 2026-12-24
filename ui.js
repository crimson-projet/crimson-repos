import { PERSONAS } from "./personnalite.js";

export function createUI(root = document) {
  const messagesEl = root.getElementById("messages");
  const formEl = root.getElementById("chat-form");
  const inputEl = root.getElementById("prompt-input");
  const imageInputEl = root.getElementById("image-url-input");
  const personaSelectEl = root.getElementById("persona-select");
  const clearBtnEl = root.getElementById("clear-btn");
  const errorEl = root.getElementById("error-banner");
  const submitBtnEl = formEl?.querySelector('button[type="submit"]');

  function escapeText(value) {
    return String(value ?? "");
  }

  function renderPersonas(selectedId) {
    if (!personaSelectEl) return;
    personaSelectEl.innerHTML = "";
    for (const p of Object.values(PERSONAS)) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.label;
      opt.selected = p.id === selectedId;
      personaSelectEl.appendChild(opt);
    }
  }

  function addBubble(role, text, imageUrl = null) {
    if (!messagesEl) return null;
    const article = document.createElement("article");
    article.className = `msg msg-${role}`;

    if (imageUrl) {
      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = "Image jointe";
      img.loading = "lazy";
      article.appendChild(img);
    }

    const p = document.createElement("p");
    p.textContent = escapeText(text);
    article.appendChild(p);

    messagesEl.appendChild(article);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return article;
  }

  function renderHistory(turns) {
    if (!messagesEl) return;
    messagesEl.innerHTML = "";
    for (const turn of turns) {
      addBubble("user", turn.user, turn.imageUrl || null);
      addBubble("assistant", turn.assistant, null);
    }
  }

  function setLoading(isLoading) {
    if (submitBtnEl) submitBtnEl.disabled = isLoading;
    if (inputEl) inputEl.disabled = isLoading;
    let loader = root.getElementById("typing-indicator");

    if (isLoading && !loader && messagesEl) {
      loader = document.createElement("div");
      loader.id = "typing-indicator";
      loader.className = "msg msg-assistant loading";
      loader.textContent = "Analyse en cours...";
      messagesEl.appendChild(loader);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    } else if (!isLoading && loader) {
      loader.remove();
    }
  }

  function setError(message = "") {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  function getFormValues() {
    const prompt = inputEl?.value.trim() || "";
    const imageUrl = imageInputEl?.value.trim() || "";
    return { prompt, imageUrl };
  }

  function clearInputs({ keepImage = false } = {}) {
    if (inputEl) inputEl.value = "";
    if (!keepImage && imageInputEl) imageInputEl.value = "";
  }

  return {
    formEl,
    personaSelectEl,
    clearBtnEl,
    renderPersonas,
    addBubble,
    renderHistory,
    setLoading,
    setError,
    getFormValues,
    clearInputs,
  };
}
