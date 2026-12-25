(() => {
  "use strict";

  const LANGS = [
    ["en", "English"],
    ["es", "Spanish"],
    ["pt-BR", "Portuguese"],
    ["ja", "Japanese"],
    ["fr", "French"],
    ["de", "German"],
    ["ru", "Russian"],
  ];
  const TONES = [
    ["kind", "Kind"],
    ["mild", "Mild"],
    ["normal", "Normal"],
    ["buddy", "Buddy"],
    ["aggressive", "Aggressive"],
  ];
  // Reply previews also use "message-content-*" ids, hence the filter in scan().
  const CONTENT_SELECTOR = 'li[id^="chat-messages-"] div[id^="message-content-"]';
  const EDITOR_SELECTOR = 'div[role="textbox"][data-slate-editor="true"]';

  // Discord's send button (exact label, so the gift button is not matched).
  const SEND_SELECTOR = 'button[aria-label="Send Message"], button[aria-label="Enviar mensagem"]';

  // Incoming messages default to the browser's language.
  const browserLang = LANGS.find(([code]) => code.startsWith(navigator.language.slice(0, 2)))?.[0] || "en";
  const prefs = { lang: "en", readLang: browserLang, tone: "normal", auto: true };
  // Open translations, to survive Discord's virtualized list.
  const opened = new Map();

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(className, label, onClick) {
    const node = el("button", className, label);
    node.type = "button"; // must not submit Discord's <form>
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
      return { error: "The extension was reloaded. Refresh the page (F5)." };
    }
  }

  // ---------- Other people's messages ----------

  function readMessage(node) {
    let text = "";
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        // Skip the "(edited)" marker and screen-reader-only text.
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
      wrapper.append(button("dt-translate-link", "Translate", () => translateIncoming(wrapper, id)));
      return;
    }
    const box = el("div", "dt-result" + (state.error ? " dt-error" : ""));
    if (state.emotion) box.append(el("div", "dt-emotion", `Likely mood: ${state.emotion}`));
    box.append(el("span", "dt-result-text", state.loading ? "Translating..." : state.error || state.translation));
    if (!state.loading) {
      if (state.error) {
        box.append(button("dt-small", "Try again", () => translateIncoming(wrapper, id)));
      }
      box.append(
        button("dt-small", "Hide", () => {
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

    const result = await requestTranslation({ text, direction: "in", targetLang: prefs.readLang });
    if (opened.get(id) !== state) return; // closed or edited in the meantime
    opened.set(id, { source: text, ...result });
    // Discord may have recreated the message while translating.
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

  // ---------- My message ----------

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

  // The Slate editor rejects direct DOM edits: select all and simulate a paste.
  async function replaceEditorText(editor, text) {
    editor.focus();
    const range = document.createRange();
    range.selectNodeContents(editor);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    await nextFrame(); // Slate syncs the selection with a delay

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

  // Intercept your own sends (synthetic events, like our Enter, pass through).
  function interceptSend(event, form) {
    const root = form?.querySelector(":scope > .dt-composer");
    const editor = form?.querySelector(EDITOR_SELECTOR);
    if (!event.isTrusted || !prefs.auto || !root || !editor) return;
    const text = readEditor(editor);
    // "/" commands and already translated text go out untouched.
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
      // With autocomplete open, Enter only picks the suggestion.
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
    let busy = false; // auto-send in progress

    const getEditor = () => form.querySelector(EDITOR_SELECTOR);

    function closePreview() {
      requestSeq += 1; // discard replies still on the way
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
          button("dt-btn dt-primary", "Replace in chat", async () => {
            const editor = getEditor();
            if (!editor) return;
            if (await replaceEditorText(editor, translation)) {
              root.dtApproved = readEditor(editor); // next Enter sends without translating again
              closePreview();
              return;
            }
            try {
              await navigator.clipboard.writeText(translation);
              status.textContent = "Could not replace it. Copied: select the text and press Ctrl+V.";
            } catch {
              status.textContent = "Could not replace it. Copy the text above manually.";
            }
          })
        );
      }
      if (lastSource) {
        actions.append(button("dt-btn", "Regenerate", () => translateDraft(lastSource, true)));
      }
      actions.append(button("dt-btn", "Close", closePreview), status);
      preview.replaceChildren(body, actions);
    }

    async function translateDraft(text, fresh) {
      const seq = ++requestSeq;
      busy = false;
      lastSource = text;
      translateButton.disabled = true;
      preview.hidden = false;
      preview.replaceChildren(el("div", "dt-preview-text", "Translating..."));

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
      if (busy) return; // repeated Enter while translating
      const seq = ++requestSeq;
      const startChannel = location.pathname;
      const cancelled = () => seq !== requestSeq || location.pathname !== startChannel;
      busy = true;
      lastSource = text;
      translateButton.disabled = false;
      preview.hidden = false;
      const cancel = el("div", "dt-actions");
      cancel.append(button("dt-btn", "Cancel send", closePreview));
      preview.replaceChildren(el("div", "dt-preview-text", "Translating and sending..."), cancel);

      const result = await requestTranslation({ text, direction: "out", targetLang: prefs.lang, tone: prefs.tone });
      if (cancelled()) return;
      busy = false;
      const editor = getEditor();

      // On any failure nothing is sent: the text stays in the box and you decide.
      if (!result.translation) {
        showPreview(result.error, { isError: true });
        preview.querySelector(".dt-actions").prepend(
          button("dt-btn", "Send untranslated", () => {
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
      if (!editor || readEditor(editor) !== text) return hold("You changed the text, so I did not send it.");

      busy = true;
      const replaced = await replaceEditorText(editor, result.translation);
      if (cancelled()) return;
      busy = false;
      if (!replaced) return hold("Could not replace the text, so I did not send it.");

      const translated = readEditor(editor);
      root.dtApproved = translated;
      pressEnter(editor);
      await nextFrame();
      if (cancelled()) return;
      if (readEditor(editor) === translated) return hold("Translation is in the box. Press Enter to send.");
      root.dtApproved = null;
      closePreview();
    }
    root.dtAutoSend = autoSend;

    const select = el("select", "dt-select");
    select.title = "Language to send in";
    for (const [value, label] of LANGS) select.add(new Option(label, value));
    select.addEventListener("change", () => {
      prefs.lang = select.value;
      chrome.storage.local.set({ lang: prefs.lang });
      syncControls();
    });

    const readSelect = el("select", "dt-select");
    readSelect.title = "Language for incoming messages";
    for (const [value, label] of LANGS) readSelect.add(new Option(`Read in: ${label}`, value));
    readSelect.addEventListener("change", () => {
      prefs.readLang = readSelect.value;
      chrome.storage.local.set({ readLang: prefs.readLang });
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

    const translateButton = button("dt-btn dt-primary dt-go", "Translate", () => {
      const editor = getEditor();
      const text = editor ? readEditor(editor) : "";
      if (text) {
        translateDraft(text, false);
      } else {
        lastSource = "";
        showPreview("Type your message in the text box first.", { isError: true });
      }
    });

    const autoButton = button("dt-tone dt-auto", "", () => {
      prefs.auto = !prefs.auto;
      chrome.storage.local.set({ auto: prefs.auto });
      if (!prefs.auto) closePreview();
      syncControls();
    });
    autoButton.title = "When on, Enter translates and sends the message";

    bar.append(select, ...toneButtons, autoButton, translateButton, readSelect);
    root.append(preview, bar);

    root.dtSync = () => {
      select.value = prefs.lang;
      readSelect.value = prefs.readLang;
      const label = prefs.auto ? "Translate on send: on" : "Translate on send: off";
      // Write only on change, so the MutationObserver is not woken forever.
      if (autoButton.textContent !== label) autoButton.textContent = label;
      autoButton.classList.toggle("dt-active", prefs.auto);
      for (const node of toneButtons) {
        node.classList.toggle("dt-active", node.dataset.tone === prefs.tone);
      }
      // On channel switch, the old preview must not be pasted into the new one.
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

  // ---------- SPA observation ----------

  function scan() {
    for (const content of document.querySelectorAll(CONTENT_SELECTOR)) {
      if (content.closest('[id^="message-reply-context-"], [class*="repliedMessage"]')) continue;
      enhanceMessage(content);
    }
    for (const editor of document.querySelectorAll(EDITOR_SELECTOR)) {
      const form = editor.closest("form");
      // No <form> (or inside a message) means edit box, search, etc.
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
    if (!TONES.some(([value]) => value === prefs.tone)) prefs.tone = "normal"; // tone ids from older versions
    new MutationObserver(scheduleScan).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    scan();
  });
})();
