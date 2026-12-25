(() => {
  "use strict";

  const LANGS = [
    ["en", "Inglês"],
    ["es", "Espanhol"],
    ["ja", "Japonês"],
    ["fr", "Francês"],
    ["de", "Alemão"],
    ["ru", "Russo"],
  ];
  const TONES = [
    ["caridade", "Caridade"],
    ["leve", "Leve"],
    ["normal", "Normal"],
    ["amigao", "Amigão"],
    ["agressiva", "Agressiva"],
  ];
  // As prévias de resposta também usam id "message-content-*", por isso o filtro em scan().
  const CONTENT_SELECTOR = 'li[id^="chat-messages-"] div[id^="message-content-"]';
  const EDITOR_SELECTOR = 'div[role="textbox"][data-slate-editor="true"]';

  // Botão de enviar do Discord (o rótulo exato evita pegar o de enviar presente).
  const SEND_SELECTOR = 'button[aria-label="Send Message"], button[aria-label="Enviar mensagem"]';

  const prefs = { lang: "en", tone: "normal", auto: true };
  // Traduções abertas, para sobreviver à lista virtualizada do Discord.
  const opened = new Map();

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(className, label, onClick) {
    const node = el("button", className, label);
    node.type = "button"; // dentro do <form> do Discord não pode submeter
    node.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    });
    return node;
  }

  async function requestTranslation(payload) {
    try {
      return await chrome.runtime.sendMessage({ type: "translate", payload });
    } catch {
      return { error: "A extensão foi recarregada. Atualize a página (F5)." };
    }
  }

  // ---------- Mensagens dos outros ----------

  function readMessage(node) {
    let text = "";
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        // Ignora o marcador "(editado)" e textos só para leitor de tela.
        if (child.matches('time, [class*="timestamp"], [class*="hiddenVisually"]')) continue;
        if (child.tagName === "IMG") text += child.alt;
        else if (child.tagName === "BR") text += "\n";
        else text += readMessage(child);
      }
    }
    return text;
  }

  function renderIncoming(wrapper, id) {
    const state = opened.get(id);
    wrapper.replaceChildren();

    if (!state) {
      wrapper.append(button("dt-translate-link", "Traduzir", () => translateIncoming(wrapper, id)));
      return;
    }
    const box = el("div", "dt-result" + (state.error ? " dt-error" : ""));
    if (state.emotion) box.append(el("div", "dt-emotion", `Sentimento provável: ${state.emotion}`));
    box.append(el("span", "dt-result-text", state.loading ? "Traduzindo..." : state.error || state.translation));
    if (!state.loading) {
      if (state.error) {
        box.append(button("dt-small", "Tentar de novo", () => translateIncoming(wrapper, id)));
      }
      box.append(
        button("dt-small", "Ocultar", () => {
          opened.delete(id);
          renderIncoming(wrapper, id);
        })
      );
    }
    wrapper.append(box);
  }

  async function translateIncoming(wrapper, id) {
    const text = wrapper.dataset.source;
    const state = { loading: true, source: text };
    opened.set(id, state);
    renderIncoming(wrapper, id);

    const result = await requestTranslation({ text, direction: "in", targetLang: "pt-BR" });
    if (opened.get(id) !== state) return; // fechado ou editado nesse meio tempo
    opened.set(id, { source: text, ...result });
    // O Discord pode ter recriado a mensagem enquanto a tradução rodava.
    const current = document.querySelector(`.dt-message[data-for="${CSS.escape(id)}"]`);
    if (current) renderIncoming(current, id);
  }

  function enhanceMessage(content) {
    const id = content.id;
    const text = readMessage(content).trim();
    let wrapper = content.parentElement.querySelector(`:scope > .dt-message[data-for="${CSS.escape(id)}"]`);

    if (!text) {
      wrapper?.remove();
      return;
    }
    if (wrapper && wrapper.dataset.source === text) return;

    if (!wrapper) {
      wrapper = el("div", "dt-message");
      wrapper.dataset.for = id;
      content.after(wrapper);
    }
    wrapper.dataset.source = text;
    if (opened.has(id) && opened.get(id).source !== text) opened.delete(id);
    renderIncoming(wrapper, id);
  }

  // ---------- Minha mensagem ----------

  function readEditor(editor) {
    const blocks = [...editor.children].filter((child) => child.dataset.slateNode === "element");
    const lines = (blocks.length ? blocks : [editor]).map((block) => {
      const clone = block.cloneNode(true);
      clone.querySelectorAll("[data-slate-placeholder]").forEach((node) => node.remove());
      return readMessage(clone);
    });
    return lines.join("\n").replace(/[\uFEFF\u200B]/g, "").trim();
  }

  const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 150));

  // O editor (Slate) não aceita alteração direta do DOM: selecionamos tudo e simulamos um "colar".
  async function replaceEditorText(editor, text) {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    await nextFrame(); // o Slate sincroniza a seleção com atraso

    const data = new DataTransfer();
    data.setData("text/plain", text);
    editor.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    await nextFrame();

    const squash = (value) => value.replace(/\s+/g, "");
    return squash(readEditor(editor)) === squash(text);
  }

  function pressEnter(editor) {
    editor.focus();
    const options = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
    editor.dispatchEvent(new KeyboardEvent("keydown", options));
  }

  // Intercepta o envio feito por você (eventos sintéticos, como o nosso Enter, passam direto).
  function interceptSend(event, form) {
    const root = form?.querySelector(":scope > .dt-composer");
    const editor = form?.querySelector(EDITOR_SELECTOR);
    if (!event.isTrusted || !prefs.auto || !root || !editor) return;
    const text = readEditor(editor);
    // Comandos "/" e textos que já são a tradução seguem sem mexer.
    if (!text || text.startsWith("/") || text === root.dtApproved) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    root.dtAutoSend(text);
  }

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.isComposing) return;
      const editor = event.target.closest?.(EDITOR_SELECTOR);
      if (!editor || editor.closest('li[id^="chat-messages-"]')) return;
      const form = editor.closest("form");
      // Com o autocompletar aberto, o Enter só escolhe a sugestão.
      if (editor.getAttribute("aria-expanded") === "true") return;
      if (form?.querySelector('[role="listbox"], [class*="autocomplete"] [role="option"]')) return;
      interceptSend(event, form);
    },
    true
  );
  window.addEventListener(
    "click",
    (event) => {
      const send = event.target.closest?.(SEND_SELECTOR);
      if (send) interceptSend(event, send.closest("form"));
    },
    true
  );

  function buildComposer(form) {
    const root = el("div", "dt-composer");
    const preview = el("div", "dt-preview");
    preview.hidden = true;
    const bar = el("div", "dt-bar");
    let requestSeq = 0;
    let channel = location.pathname;
    let lastSource = "";
    let busy = false; // envio automático em andamento

    const getEditor = () => form.querySelector(EDITOR_SELECTOR);

    function closePreview() {
      requestSeq += 1; // descarta respostas que ainda estão a caminho
      busy = false;
      preview.hidden = true;
      preview.replaceChildren();
      translateButton.disabled = false;
    }

    function showPreview(message, { isError = false, translation = "" } = {}) {
      preview.hidden = false;
      const body = el("div", "dt-preview-text" + (isError ? " dt-error" : ""), message);
      const actions = el("div", "dt-actions");
      const status = el("span", "dt-status");

      if (translation) {
        actions.append(
          button("dt-btn dt-primary", "Substituir no chat", async () => {
            const editor = getEditor();
            if (!editor) return;
            if (await replaceEditorText(editor, translation)) {
              root.dtApproved = readEditor(editor); // o próximo Enter envia sem traduzir de novo
              closePreview();
              return;
            }
            try {
              await navigator.clipboard.writeText(translation);
              status.textContent = "Não consegui substituir. Copiei: selecione o texto e use Ctrl+V.";
            } catch {
              status.textContent = "Não consegui substituir. Copie o texto acima manualmente.";
            }
          })
        );
      }
      if (lastSource) {
        actions.append(button("dt-btn", "Regerar", () => translateDraft(lastSource, true)));
      }
      actions.append(button("dt-btn", "Fechar", closePreview), status);
      preview.replaceChildren(body, actions);
    }

    async function translateDraft(text, fresh) {
      const seq = ++requestSeq;
      busy = false;
      lastSource = text;
      translateButton.disabled = true;
      preview.hidden = false;
      preview.replaceChildren(el("div", "dt-preview-text", "Traduzindo..."));

      const result = await requestTranslation({
        text,
        direction: "out",
        targetLang: prefs.lang,
        tone: prefs.tone,
        fresh,
      });
      if (seq !== requestSeq) return;
      translateButton.disabled = false;
      if (result.translation) showPreview(result.translation, { translation: result.translation });
      else showPreview(result.error, { isError: true });
    }

    async function autoSend(text) {
      if (busy) return; // Enter repetido enquanto traduz
      const seq = ++requestSeq;
      const startChannel = location.pathname;
      const cancelled = () => seq !== requestSeq || location.pathname !== startChannel;
      busy = true;
      lastSource = text;
      translateButton.disabled = false;
      preview.hidden = false;
      const cancel = el("div", "dt-actions");
      cancel.append(button("dt-btn", "Cancelar envio", closePreview));
      preview.replaceChildren(el("div", "dt-preview-text", "Traduzindo e enviando..."), cancel);

      const result = await requestTranslation({ text, direction: "out", targetLang: prefs.lang, tone: prefs.tone });
      if (cancelled()) return;
      busy = false;
      const editor = getEditor();

      // Em qualquer falha nada é enviado: o texto fica na caixa e você decide.
      if (!result.translation) {
        showPreview(result.error, { isError: true });
        preview.querySelector(".dt-actions").prepend(
          button("dt-btn", "Enviar sem traduzir", () => {
            const current = getEditor();
            closePreview();
            if (current) pressEnter(current);
          })
        );
        return;
      }
      const hold = (reason) => {
        showPreview(result.translation, { translation: result.translation });
        preview.querySelector(".dt-status").textContent = reason;
      };
      if (!editor || readEditor(editor) !== text) return hold("Você mudou o texto, então não enviei.");

      busy = true;
      const replaced = await replaceEditorText(editor, result.translation);
      if (cancelled()) return;
      busy = false;
      if (!replaced) return hold("Não consegui substituir o texto, então não enviei.");

      const translated = readEditor(editor);
      root.dtApproved = translated;
      pressEnter(editor);
      await nextFrame();
      if (cancelled()) return;
      if (readEditor(editor) === translated) return hold("Tradução na caixa. Aperte Enter para enviar.");
      root.dtApproved = null;
      closePreview();
    }
    root.dtAutoSend = autoSend;

    const select = el("select", "dt-select");
    select.title = "Idioma de destino";
    for (const [value, label] of LANGS) select.add(new Option(label, value));
    select.addEventListener("change", () => {
      prefs.lang = select.value;
      chrome.storage.local.set({ lang: prefs.lang });
      syncControls();
    });

    const toneButtons = TONES.map(([value, label]) => {
      const node = button("dt-tone", label, () => {
        prefs.tone = value;
        chrome.storage.local.set({ tone: value });
        syncControls();
      });
      node.dataset.tone = value;
      return node;
    });

    const translateButton = button("dt-btn dt-primary dt-go", "Traduzir", () => {
      const editor = getEditor();
      const text = editor ? readEditor(editor) : "";
      if (text) {
        translateDraft(text, false);
      } else {
        lastSource = "";
        showPreview("Digite a mensagem na caixa de texto primeiro.", { isError: true });
      }
    });

    const autoButton = button("dt-tone dt-auto", "", () => {
      prefs.auto = !prefs.auto;
      chrome.storage.local.set({ auto: prefs.auto });
      if (!prefs.auto) closePreview();
      syncControls();
    });
    autoButton.title = "Com isto ligado, o Enter traduz e envia a mensagem";

    bar.append(select, ...toneButtons, autoButton, translateButton);
    root.append(preview, bar);

    root.dtSync = () => {
      select.value = prefs.lang;
      const label = prefs.auto ? "Traduzir ao enviar: ligado" : "Traduzir ao enviar: desligado";
      // Só escreve se mudou, para não acordar o MutationObserver sem parar.
      if (autoButton.textContent !== label) autoButton.textContent = label;
      autoButton.classList.toggle("dt-active", prefs.auto);
      for (const node of toneButtons) {
        node.classList.toggle("dt-active", node.dataset.tone === prefs.tone);
      }
      // Ao trocar de canal, a prévia do canal anterior não pode ser colada no novo.
      if (channel !== location.pathname) {
        channel = location.pathname;
        closePreview();
      }
    };
    return root;
  }

  function syncControls() {
    document.querySelectorAll(".dt-composer").forEach((node) => node.dtSync?.());
  }

  // ---------- Observação da SPA ----------

  function scan() {
    for (const content of document.querySelectorAll(CONTENT_SELECTOR)) {
      if (content.closest('[id^="message-reply-context-"], [class*="repliedMessage"]')) continue;
      enhanceMessage(content);
    }
    for (const editor of document.querySelectorAll(EDITOR_SELECTOR)) {
      const form = editor.closest("form");
      // Sem <form> (ou dentro de uma mensagem) é a caixa de edição, busca etc.
      if (!form || editor.closest('li[id^="chat-messages-"]')) continue;
      if (!form.querySelector(":scope > .dt-composer")) form.prepend(buildComposer(form));
    }
    syncControls();
  }

  let scheduled = false;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      scan();
    }, 200);
  }

  chrome.storage.local.get(prefs).then((stored) => {
    Object.assign(prefs, stored);
    new MutationObserver(scheduleScan).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    scan();
  });
})();
