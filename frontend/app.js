/* ReforçoIA - Front-end
 * Conversa com o backend (FastAPI) pelas rotas /api.
 * O backend é quem decide o que mostrar em cada nível; aqui só desenhamos o que ele devolve.
 */

// ---------------------------------------------------------------------------
// Configuração: endereço do backend.
// Aberta em localhost (servidor local) usa o backend local; em qualquer outro lugar usa o do Render.
// ---------------------------------------------------------------------------
const API_PUBLICA = "https://reforcoia.onrender.com";
const API_LOCAL = "http://localhost:8000";
const API_URL =
  window.REFORCOIA_API_URL ||
  (["localhost", "127.0.0.1"].includes(location.hostname) ? API_LOCAL : API_PUBLICA);

// ---------------------------------------------------------------------------
// Estado e elementos da tela
// ---------------------------------------------------------------------------
// previousId: última análise bem-sucedida. É enviada ao reanalisar, para a IA comparar as versões do código.
const state = { sessionId: null, previousId: null, level: 1, resolved: false, celebrating: false, thinking: false, busy: false, rodadas: [0, 0, 0], rodadasMax: 3, itens: [[], [], []], chave: "", total: 0 };

const $ = (id) => document.getElementById(id);
const el = {
  codeEditor: $("codeEditor"),
  codeHighlight: $("codeHighlight"),
  codeHighlightCode: $("codeHighlightCode"),
  terminalInput: $("terminalInput"),
  analyzeBtn: $("analyzeBtn"),
  analyzeIcon: $("analyzeIcon"),
  spinner: $("spinner"),
  analyzeLabel: $("analyzeLabel"),
  clearCodeBtn: $("clearCodeBtn"),
  feedback: $("feedbackContent"),
  emptyState: $("emptyState"),
  errorBox: $("errorBox"),
  errorText: $("errorText"),
  itemsList: $("itemsList"),
  cardCongrats: $("cardCongrats"),
  congratsText: $("congratsText"),
  lvlBtns: [1, 2, 3].map((n) => $("lvlBtn" + n)),
  lvlCounts: [1, 2, 3].map((n) => $("lvlCount" + n)),
  anotherBtn: $("anotherBtn"),
  anotherLabel: $("anotherLabel"),
  levelIndicator: $("levelIndicator"),
  increaseBtn: $("increaseLevelBtn"),
  increaseLabel: $("increaseLabel"),
  resolveBtn: $("resolveBtn"),
  resolveLabel: $("resolveLabel"),
  badgeText: $("badgeText"),
  apiDot: $("apiDot"),
  apiText: $("apiText"),
};

// ---------------------------------------------------------------------------
// Utilitários de texto
// ---------------------------------------------------------------------------
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// A resposta da IA é texto puro: escapamos o HTML e só então trocamos `trecho` por um selo de código.
function formatCodeText(text, color) {
  return escapeHtml(text).replace(/`([^`]+)`/g, `<code class="ic ic-${color}">$1</code>`);
}

// ---------------------------------------------------------------------------
// Comunicação com a API
// ---------------------------------------------------------------------------
function erroDaApi(status, data) {
  const detalhe = data && data.detail;
  if (status === 422) {
    return "Dados inválidos. Confira se o código não está vazio nem grande demais (máximo de 20.000 caracteres).";
  }
  if (typeof detalhe === "string") return detalhe;
  return `Erro inesperado do servidor (${status}).`;
}

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (_) {
    const err = new Error(`Não foi possível conectar ao servidor em ${API_URL}. Verifique se o backend está rodando.`);
    err.network = true;
    throw err;
  }
  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    /* resposta sem JSON */
  }
  if (!res.ok) throw new Error(erroDaApi(res.status, data));
  return data;
}

// ---------------------------------------------------------------------------
// Renderização
// ---------------------------------------------------------------------------
function showError(message) {
  el.errorText.textContent = message;
  el.errorBox.classList.remove("hidden");
  el.feedback.scrollTop = 0; // o aviso fica no topo: garante que o aluno o veja
}

function hideError() {
  el.errorBox.classList.add("hidden");
}

// Cada nível mostra só as suas respostas, em ordem, e guarda as já usadas ao trocar de nível
const LEVEL_CARD = [
  { cls: "card-q", titulo: "Pergunta guiada", cor: "q" },
  { cls: "card-h", titulo: "Dica / conceito", cor: "h" },
  { cls: "card-c", titulo: "Aprofundamento teórico", cor: "c" },
];

function renderItems() {
  const tipo = LEVEL_CARD[state.level - 1];
  const lista = state.celebrating ? [] : state.itens[state.level - 1] || [];
  el.itemsList.innerHTML = lista
    .map((texto, i) => `<div class="card ${tipo.cls}"><h3>${tipo.titulo} ${i + 1}</h3><p>${formatCodeText(texto, tipo.cor)}</p></div>`)
    .join("");
  return lista.length;
}

function renderSession(s) {
  state.sessionId = s.id_sessao;
  state.previousId = s.id_sessao;
  state.level = s.nivel_ajuda;
  state.resolved = s.bug_resolvido;
  state.rodadas = s.rodadas_por_nivel;
  state.rodadasMax = s.rodadas_max;

  el.emptyState.classList.add("hidden");
  // Bug resolvido pela IA: mostra só os parabéns (não há mais o que perguntar)
  const parabens = s.resposta_ia.codigo_correto ? s.resposta_ia.parabens : "";
  state.celebrating = Boolean(parabens);
  el.cardCongrats.classList.toggle("hidden", !parabens);
  el.congratsText.innerHTML = parabens ? formatCodeText(parabens, "q") : "";

  const chave = `${s.id_sessao}:${s.nivel_ajuda}`;
  const antes = chave === state.chave ? state.total : 0;
  state.itens = s.itens_por_nivel;
  const total = renderItems();
  state.chave = chave;
  state.total = total;
  updateControls();
  // resposta nova no mesmo nível: desce até ela; qualquer outra mudança volta ao topo
  el.feedback.scrollTop = total > antes && antes > 0 ? el.feedback.scrollHeight : 0;
}

function resetPanel() {
  state.sessionId = null;
  state.level = 1;
  state.resolved = false;
  state.celebrating = false;
  state.rodadas = [0, 0, 0];
  state.itens = [[], [], []];
  state.chave = "";
  state.total = 0;
  el.itemsList.innerHTML = "";
  el.cardCongrats.classList.add("hidden");
  el.emptyState.classList.remove("hidden");
  hideError();
  updateControls();
}

function updateControls() {
  const hasSession = state.sessionId !== null;
  const locked = !hasSession || state.busy || state.celebrating; // com os parabéns não há mais ajuda a liberar

  el.lvlBtns.forEach((btn, i) => {
    btn.className = "lvl-btn lvl-" + (i + 1) + (hasSession && state.level === i + 1 ? " is-active" : "");
    btn.disabled = locked;
  });
  el.lvlCounts.forEach((c, i) => {
    c.textContent = hasSession ? `${state.rodadas[i]} de ${state.rodadasMax}` : "";
  });
  el.levelIndicator.textContent = hasSession ? `Nível ${state.level} de 3` : "Sem análise";

  const atMax = hasSession && state.level >= 3;
  el.increaseBtn.disabled = locked || atMax;
  el.increaseLabel.textContent = atMax ? "Nível máximo de ajuda liberado" : "▲ Aumentar Nível de Ajuda (Ainda com dúvidas)";

  const used = state.rodadas[state.level - 1];
  const exhausted = atMax && used >= state.rodadasMax;
  el.anotherBtn.disabled = locked || state.resolved || exhausted;
  el.anotherLabel.textContent = state.thinking
    ? "Pensando..."
    : exhausted
    ? "Rodadas do nível máximo esgotadas"
    : hasSession && used >= state.rodadasMax
    ? `↻ Nova pergunta no nível ${state.level + 1}`
    : "↻ Outra pergunta neste nível";

  el.resolveBtn.disabled = locked || state.resolved;
  el.resolveLabel.textContent = state.resolved ? "Bug resolvido ✓" : "Já resolvi o bug";
  el.badgeText.textContent = state.resolved ? "Bug Resolvido" : "Modo Socrático Ativo";
}

function setBusy(busy, analyzing = false) {
  state.busy = busy;
  el.analyzeBtn.disabled = busy;
  el.spinner.classList.toggle("hidden", !(busy && analyzing));
  el.analyzeIcon.classList.toggle("hidden", busy && analyzing);
  el.analyzeLabel.textContent = busy && analyzing ? "Analisando com IA..." : "Analisar Código";
  updateControls();
}

function setApiStatus(kind, text) {
  const dots = { ok: "ok", warn: "warn", off: "off" };
  el.apiDot.className = "dot " + (dots[kind] || "");
  el.apiText.textContent = text;
}

// ---------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------
async function run(action, analyzing = false) {
  hideError();
  setBusy(true, analyzing);
  try {
    renderSession(await action());
  } catch (err) {
    // Uma análise nova que falha não deve deixar a resposta do código anterior na tela
    if (analyzing) resetPanel();
    showError(err.message);
    if (err.network) checkHealth();
  } finally {
    state.thinking = false;
    setBusy(false, analyzing);
  }
}

function analyze() {
  if (state.busy) return;
  const codigo = el.codeEditor.value;
  if (!codigo.trim()) {
    showError("Cole um código para analisar.");
    el.codeEditor.focus();
    return;
  }
  run(
    () =>
      api("/api/sessoes", {
        method: "POST",
        body: JSON.stringify({
          codigo,
          erro_terminal: el.terminalInput.value,
          linguagem: "auto",
          nivel_ajuda: 1, // o método socrático começa só com a pergunta
          id_sessao_anterior: state.previousId, // null na primeira análise
        }),
      }),
    true
  );
}

function selectLevel(level) {
  if (state.busy || state.sessionId === null || level === state.level) return;
  run(() =>
    api(`/api/sessoes/${state.sessionId}/nivel`, {
      method: "PUT",
      body: JSON.stringify({ nivel_ajuda: level }),
    })
  );
}

function increaseLevel() {
  if (state.busy || state.sessionId === null || state.level >= 3) return;
  run(() => api(`/api/sessoes/${state.sessionId}/aumentar-nivel`, { method: "POST" }));
}

function anotherQuestion() {
  if (state.busy || state.sessionId === null || state.resolved) return;
  state.thinking = true;
  run(() => api(`/api/sessoes/${state.sessionId}/outra-pergunta`, { method: "POST" }));
}

function markResolved() {
  if (state.busy || state.sessionId === null || state.resolved) return;
  run(() => api(`/api/sessoes/${state.sessionId}/resolvido`, { method: "POST" }));
}

function clearAll() {
  el.codeEditor.value = "";
  renderCode();
  el.terminalInput.value = "";
  state.previousId = null; // recomeço: a próxima análise não é comparada com nada
  resetPanel();
  el.codeEditor.focus();
}

async function checkHealth() {
  try {
    const res = await fetch(API_URL + "/api/saude");
    const data = await res.json();
    if (data.ia_configurada) setApiStatus("ok", `API online · ${data.modelo}`);
    else setApiStatus("warn", "API online · IA sem chave");
  } catch (_) {
    setApiStatus("off", "API offline");
  }
}

// ---------------------------------------------------------------------------
// Realce de sintaxe: o <pre> colorido fica por baixo do textarea (texto transparente)
// ---------------------------------------------------------------------------
const LANGS = ["python", "javascript", "typescript", "java", "c", "cpp", "csharp", "php", "ruby", "go"];
const CONTROL_KW = new Set([
  "if", "else", "elif", "for", "while", "return", "in", "import", "from", "try", "except", "finally",
  "with", "yield", "break", "continue", "raise", "await", "async", "switch", "case", "throw", "catch",
  "do", "pass", "not", "and", "or",
]);

function highlightCode(code) {
  if (!window.hljs || !code.trim()) return escapeHtml(code);
  try {
    const tpl = document.createElement("template"); // inerte: nada executa aqui dentro
    tpl.innerHTML = hljs.highlightAuto(code, LANGS).value; // o hljs já escapa o HTML do código
    tpl.content.querySelectorAll(".hljs-keyword").forEach((k) => {
      if (CONTROL_KW.has(k.textContent.trim())) k.classList.add("kw-ctrl");
    });
    return tpl.innerHTML;
  } catch (_) {
    return escapeHtml(code);
  }
}

function syncCodeScroll() {
  el.codeHighlight.scrollTop = el.codeEditor.scrollTop;
  el.codeHighlight.scrollLeft = el.codeEditor.scrollLeft;
}

function renderCode() {
  // "\n" no fim mantém a última linha vazia com a mesma altura do textarea
  el.codeHighlightCode.innerHTML = highlightCode(el.codeEditor.value) + "\n";
  syncCodeScroll();
}

let highlightTimer = null;
function onCodeInput() {
  if (el.codeEditor.value.length < 4000) return renderCode();
  // código grande: mostra o texto simples na hora e colore logo depois
  el.codeHighlightCode.innerHTML = escapeHtml(el.codeEditor.value) + "\n";
  clearTimeout(highlightTimer);
  highlightTimer = setTimeout(renderCode, 150);
}

// ---------------------------------------------------------------------------
// Eventos e inicialização
// ---------------------------------------------------------------------------
el.codeEditor.addEventListener("input", onCodeInput);
el.codeEditor.addEventListener("scroll", syncCodeScroll);
el.analyzeBtn.addEventListener("click", analyze);
el.clearCodeBtn.addEventListener("click", clearAll);
el.increaseBtn.addEventListener("click", increaseLevel);
el.anotherBtn.addEventListener("click", anotherQuestion);
el.resolveBtn.addEventListener("click", markResolved);
el.lvlBtns.forEach((btn) => btn.addEventListener("click", () => selectLevel(Number(btn.dataset.level))));

[el.codeEditor, el.terminalInput].forEach((field) =>
  field.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      analyze();
    }
  })
);

renderCode();
resetPanel();
checkHealth();
