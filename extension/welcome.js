"use strict";

const TEXT = {
  pt: {
    planTitle: "Esta extensão exige um plano pago do Claude Code",
    planQuestion: "Você tem um plano pago no Claude Code (Pro, Max, Team ou Enterprise)? O plano gratuito não funciona.",
    yes: "Sim, tenho", no: "Não tenho",
    title: "Falta pouco para começar a traduzir",
    s1: "Instale o Claude Code e faça login", s1text: "Instale pelo site oficial, abra o terminal, digite claude e entre com a sua conta.", s1link: "Abrir o guia oficial",
    s2: "Instale o programa tradutor", s2text: "É ele que liga o navegador ao seu Claude Code. Baixe e execute:", download: "Baixar instalador", other: "Meu Mac é outro modelo",
    runWin: "Abra o arquivo baixado. O instalador não tem assinatura digital: se o Windows avisar, clique em “Mais informações” e “Executar assim mesmo”.",
    runUnix: "Abra o terminal na pasta de downloads e rode:",
    s3: "Confira se deu certo", check: "Verificar instalação", checking: "Verificando...",
    ok: "Tudo certo! Pode usar.", noHost: "O programa tradutor ainda não foi instalado (passo 2).", noClaude: "Programa instalado, mas o Claude Code não foi encontrado (passo 1).", outdated: "O programa instalado é de uma versão antiga: rode o instalador de novo (passo 2).", noLogin: "Claude Code encontrado, mas sem login (passo 1).",
    s4: "Abra o Discord", s4text: "Recarregue o discord.com (F5). Atenção: “Translate on send” vem ligado e envia a mensagem já traduzida, sem revisão. Você pode desligar na barra acima da caixa de texto. As mensagens recebidas usam o idioma do navegador; troque em “Read in”, na mesma barra.",
    important: "IMPORTANTE SABER",
    facts: [
      "Como funciona: o texto vai para um pequeno programa no seu computador, que chama o seu próprio Claude Code e devolve a tradução.",
      "Usa o modelo Claude Haiku 5.5 com effort low, sem ferramentas e sem contexto extra, para gastar o mínimo possível da sua cota.",
      "Só consulta o Claude quando você pede uma tradução ou envia uma mensagem com “Translate on send” ligado. Traduções repetidas saem da memória. Se a resposta vier inválida, há uma nova tentativa.",
      "No computador, o instalador apenas copia o programa para a sua pasta de usuário e o registra no navegador. Não pede administrador e não inicia junto com o sistema.",
      "O programa só roda durante o uso e fecha após 10 minutos parado. A extensão só atua no site do Discord.",
      "Não é um vírus: não lê suas senhas nem seu login, não minera, não mostra anúncios e não envia nada ao autor. O código-fonte é aberto para conferência.",
      "Privacidade: o texto traduzido, inclusive mensagens de outras pessoas, é enviado à Anthropic pela sua conta.",
      "Modificar o Discord pode contrariar os Termos de Serviço dele. O uso é por sua conta.",
    ],
    removeTitle: "Desinstalar", removeText: "O botão remove o programa tradutor do computador e depois a extensão do navegador. O navegador vai pedir confirmação.", uninstall: "Remover programa e extensão", back: "Voltar",
    removed: "Programa removido. Confirme a remoção da extensão.", notRemoved: "Não encontrei o programa para remover automaticamente. Se você o instalou, siga o passo 1 abaixo.",
    manual: "Se preferir remover manualmente",
    steps: ["Abra o instalador baixado de novo, digite R e aperte Enter.", "Na página de extensões do navegador, clique em “Remover” nesta extensão.", "Apague o instalador da pasta de downloads."],
  },
  en: {
    planTitle: "This extension requires a paid Claude Code plan",
    planQuestion: "Do you have a paid Claude Code plan (Pro, Max, Team or Enterprise)? The free plan does not work.",
    yes: "Yes, I do", no: "No, I don't",
    title: "Almost ready to translate",
    s1: "Install Claude Code and sign in", s1text: "Install it from the official site, open a terminal, type claude and sign in.", s1link: "Open the official guide",
    s2: "Install the translator program", s2text: "It connects the browser to your Claude Code. Download and run it:", download: "Download installer", other: "My Mac is a different model",
    runWin: "Open the downloaded file. It is not digitally signed: if Windows warns you, click “More info” and “Run anyway”.",
    runUnix: "Open a terminal in your downloads folder and run:",
    s3: "Check the installation", check: "Check installation", checking: "Checking...",
    ok: "All set!", noHost: "The translator program is not installed yet (step 2).", noClaude: "Program installed, but Claude Code was not found (step 1).", outdated: "The installed program is outdated: run the installer again (step 2).", noLogin: "Claude Code found, but not signed in (step 1).",
    s4: "Open Discord", s4text: "Reload discord.com (F5). Note: “Translate on send” is on by default and sends the translated message without review. You can turn it off in the bar above the text box. Incoming messages use your browser's language; change it with “Read in” in the same bar.",
    important: "IMPORTANT TO KNOW",
    facts: [
      "How it works: the text goes to a small program on your computer, which calls your own Claude Code and returns the translation.",
      "It uses Claude Haiku 5.5 with effort low, no tools and no extra context, to spend as little of your quota as possible.",
      "It only calls Claude when you ask for a translation or send a message with “Translate on send” on. Repeated translations come from memory. An invalid answer is retried once.",
      "On your computer, the installer only copies the program to your user folder and registers it in the browser. No administrator rights and no start with the system.",
      "The program only runs while in use and closes after 10 idle minutes. The extension only acts on the Discord website.",
      "It is not a virus: it does not read your passwords or login, does not mine, shows no ads and sends nothing to the author. The source code is open to inspection.",
      "Privacy: translated text, including other people's messages, is sent to Anthropic through your account.",
      "Modifying Discord may be against its Terms of Service. Use at your own risk.",
    ],
    removeTitle: "Uninstall", removeText: "The button removes the translator program from your computer and then the extension. The browser will ask you to confirm.", uninstall: "Remove program and extension", back: "Back",
    removed: "Program removed. Confirm removing the extension.", notRemoved: "I could not find the program to remove automatically. If you installed it, follow step 1 below.",
    manual: "To remove it manually",
    steps: ["Open the downloaded installer again, type R and press Enter.", "On the browser's extensions page, click “Remove” on this extension.", "Delete the installer from your downloads folder."],
  },
  es: {
    planTitle: "Esta extensión requiere un plan de pago de Claude Code",
    planQuestion: "¿Tienes un plan de pago de Claude Code (Pro, Max, Team o Enterprise)? El plan gratuito no funciona.",
    yes: "Sí, tengo", no: "No tengo",
    title: "Falta poco para empezar a traducir",
    s1: "Instala Claude Code e inicia sesión", s1text: "Instálalo desde el sitio oficial, abre la terminal, escribe claude e inicia sesión.", s1link: "Abrir la guía oficial",
    s2: "Instala el programa traductor", s2text: "Conecta el navegador con tu Claude Code. Descárgalo y ejecútalo:", download: "Descargar instalador", other: "Mi Mac es otro modelo",
    runWin: "Abre el archivo descargado. No tiene firma digital: si Windows avisa, pulsa “Más información” y “Ejecutar de todas formas”.",
    runUnix: "Abre la terminal en tu carpeta de descargas y ejecuta:",
    s3: "Comprueba la instalación", check: "Comprobar instalación", checking: "Comprobando...",
    ok: "¡Todo listo!", noHost: "El programa traductor aún no está instalado (paso 2).", noClaude: "Programa instalado, pero no se encontró Claude Code (paso 1).", outdated: "El programa instalado es antiguo: ejecuta el instalador otra vez (paso 2).", noLogin: "Claude Code encontrado, pero sin sesión (paso 1).",
    s4: "Abre Discord", s4text: "Recarga discord.com (F5). Atención: “Translate on send” viene activado y envía el mensaje traducido sin revisión. Puedes desactivarlo en la barra sobre el cuadro de texto. Los mensajes recibidos usan el idioma del navegador; cámbialo con “Read in” en la misma barra.",
    important: "IMPORTANTE SABER",
    facts: [
      "Cómo funciona: el texto va a un pequeño programa en tu computadora, que llama a tu propio Claude Code y devuelve la traducción.",
      "Usa Claude Haiku 5.5 con effort low, sin herramientas ni contexto extra, para gastar lo menos posible de tu cuota.",
      "Solo consulta a Claude cuando pides una traducción o envías un mensaje con “Translate on send” activado. Las traducciones repetidas salen de la memoria. Una respuesta inválida se reintenta una vez.",
      "En tu computadora, el instalador solo copia el programa a tu carpeta de usuario y lo registra en el navegador. No pide administrador ni arranca con el sistema.",
      "El programa solo funciona durante el uso y se cierra tras 10 minutos sin actividad. La extensión solo actúa en el sitio de Discord.",
      "No es un virus: no lee tus contraseñas ni tu sesión, no mina, no muestra anuncios y no envía nada al autor. El código fuente está disponible.",
      "Privacidad: el texto traducido, incluidos mensajes de otras personas, se envía a Anthropic con tu cuenta.",
      "Modificar Discord puede incumplir sus Términos de Servicio. Úsalo bajo tu responsabilidad.",
    ],
    removeTitle: "Desinstalar", removeText: "El botón elimina el programa traductor y después la extensión. El navegador pedirá confirmación.", uninstall: "Eliminar programa y extensión", back: "Volver",
    removed: "Programa eliminado. Confirma la eliminación de la extensión.", notRemoved: "No encontré el programa para eliminarlo automáticamente. Si lo instalaste, sigue el paso 1 de abajo.",
    manual: "Para eliminarlo manualmente",
    steps: ["Abre otra vez el instalador descargado, escribe R y pulsa Enter.", "En la página de extensiones del navegador, pulsa “Quitar” en esta extensión.", "Borra el instalador de la carpeta de descargas."],
  },
};

const lang = TEXT[navigator.language.slice(0, 2)] ? navigator.language.slice(0, 2) : "en";
const t = TEXT[lang];
const $ = (id) => document.getElementById(id);

document.documentElement.lang = lang;
for (const node of document.querySelectorAll("[data-t]")) node.textContent = t[node.dataset.t];
for (const [id, items] of [["facts", t.facts], ["manual", t.steps]]) {
  $(id).append(...items.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
}

function show(screen) {
  $("plan").hidden = screen !== "plan";
  $("setup").hidden = screen !== "setup";
  $("remove").hidden = screen !== "remove";
  window.scrollTo(0, 0);
}

function setInstaller(os, arch) {
  const file = (name) => `installers/translator-${name}`;
  let name = "windows.exe";
  if (os === "linux") name = arch.startsWith("arm") ? "linux-arm64" : "linux-x64";
  if (os === "mac") name = arch.startsWith("arm") ? "mac-arm64" : "mac-x64";
  $("download").href = file(name);
  $("download").download = `translator-${name}`;
  $("run").textContent = os === "win" ? t.runWin : t.runUnix;
  if (os === "win") return;
  const quarantine = os === "mac" ? ` && xattr -d com.apple.quarantine translator-${name} 2>/dev/null;` : " &&";
  $("command").textContent = `chmod +x translator-${name}${quarantine} ./translator-${name}`;
  $("command").hidden = false;
  if (os === "mac") {
    const other = name === "mac-arm64" ? "mac-x64" : "mac-arm64";
    Object.assign($("other"), { href: file(other), download: `translator-${other}`, textContent: t.other, hidden: false });
    $("other").addEventListener("click", () => {
      $("command").textContent = $("command").textContent.replaceAll(name, other);
    }, { once: true });
  }
}

chrome.runtime.getPlatformInfo().then(({ os, arch }) => setInstaller(os, arch));
chrome.storage.local.get("paidPlan").then(({ paidPlan }) => show(paidPlan ? "setup" : "plan"));

$("yes").addEventListener("click", () => {
  chrome.storage.local.set({ paidPlan: true });
  show("setup");
});
$("no").addEventListener("click", () => {
  chrome.storage.local.remove("paidPlan");
  show("remove");
});
$("showRemove").addEventListener("click", () => show("remove"));
$("back").addEventListener("click", () => show("plan"));

$("check").addEventListener("click", async () => {
  $("status").textContent = t.checking;
  const reply = await chrome.runtime.sendMessage({ type: "status" });
  let message = t.ok;
  if (!reply.version) message = t.noHost;
  else if (reply.version !== chrome.runtime.getManifest().version) message = t.outdated;
  else if (!reply.claude) message = t.noClaude;
  else if (!reply.loggedIn) message = t.noLogin;
  $("status").textContent = message;
});

$("uninstall").addEventListener("click", async () => {
  const reply = await chrome.runtime.sendMessage({ type: "uninstall" });
  $("removeStatus").textContent = reply.removed ? t.removed : t.notRemoved;
  // Se a pessoa cancelar a confirmação do navegador, a página continua com o tutorial.
  chrome.management.uninstallSelf({ showConfirmDialog: true }).catch(() => {});
});
