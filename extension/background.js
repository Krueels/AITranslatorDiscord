// O navegador abre o tradutor local (pasta native/) sob demanda via Native Messaging.
const HOST_NAME = "com.aitranslator.discord";
const IDLE_MS = 10 * 60 * 1000; // sem uso por esse tempo, o programa é encerrado
const REQUEST_MS = 35 * 1000;

let port = null;
let idleTimer = null;
let nextId = 0;
const pending = new Map();

function finish(id, result) {
  const request = pending.get(id);
  if (!request) return;
  pending.delete(id);
  clearTimeout(request.timer);
  request.resolve(result);
  scheduleIdle();
}

function scheduleIdle() {
  clearTimeout(idleTimer);
  if (!port || pending.size) return;
  idleTimer = setTimeout(() => {
    port.disconnect(); // o programa recebe fim de arquivo e sai
    port = null;
  }, IDLE_MS);
}

function connect() {
  const opened = chrome.runtime.connectNative(HOST_NAME);
  opened.onMessage.addListener(({ id, ...result }) => finish(id, result));
  opened.onDisconnect.addListener(() => {
    const reason = chrome.runtime.lastError?.message || "";
    const error = reason.includes("not found")
      ? "Programa tradutor não instalado. Clique no ícone da extensão."
      : `O tradutor local fechou. ${reason}`.trim();
    if (port === opened) port = null;
    for (const id of [...pending.keys()]) finish(id, { error });
  });
  return opened;
}

function ask(message) {
  return new Promise((resolve) => {
    const id = ++nextId;
    clearTimeout(idleTimer);
    const timer = setTimeout(() => finish(id, { error: "O tradutor demorou demais." }), REQUEST_MS);
    pending.set(id, { resolve, timer });
    port ??= connect();
    port.postMessage({ id, ...message });
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const { type, payload } = message ?? {};
  if (!["translate", "status", "uninstall"].includes(type)) return false;
  ask({ type, payload }).then(sendResponse);
  return true; // resposta assíncrona
});

// Janela de instalação: abre ao instalar e ao clicar no ícone da extensão.
async function openWelcome() {
  const url = chrome.runtime.getURL("welcome.html");
  const [open] = await chrome.runtime.getContexts({ contextTypes: ["TAB"], documentUrls: [url] });
  if (open) return chrome.windows.update(open.windowId, { focused: true });
  return chrome.windows.create({ url, type: "popup", width: 720, height: 800 });
}

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") openWelcome();
});
chrome.action.onClicked.addListener(openWelcome);
