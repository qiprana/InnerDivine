/* Browser-only personalized affirmations. No tracking, network requests or accounts. */
(function () {
  "use strict";
  const STORAGE_KEY = "innerdivine.personalizedAffirmations.v1";
  const roots = document.querySelectorAll("[data-personalized-library]");
  if (!roots.length) return;

  const newId = () => window.crypto && typeof window.crypto.randomUUID === "function"
    ? window.crypto.randomUUID()
    : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  function normalized(value) {
    if (!value || typeof value !== "object" || typeof value.text !== "string") return null;
    const text = value.text.trim();
    if (!text) return null;
    const entry = {
      id: typeof value.id === "string" && value.id ? value.id : newId(),
      title: typeof value.title === "string" ? value.title.trim() : "",
      text,
      createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date().toISOString()
    };
    ["situation", "intention", "action"].forEach(function (field) {
      if (typeof value[field] === "string" && value[field].trim()) entry[field] = value[field].trim().slice(0, field === "intention" ? 6000 : 3000);
    });
    return entry;
  }
  function readEntries() {
    try {
      const data = SpaceData.get(STORAGE_KEY, []);
      if (!Array.isArray(data)) return null;
      return data.map(normalized).filter(Boolean);
    } catch (err) {
      return null;
    }
  }
  async function saveEntries(entries) {
    try {
      await SpaceData.set(STORAGE_KEY, entries);
      return true;
    } catch (err) {
      return false;
    }
  }

  roots.forEach(function (root) {
    const form = root.querySelector("[data-pa-form]");
    const titleInput = root.querySelector("[data-pa-title]");
    const textInput = root.querySelector("[data-pa-text]");
    const situationInput = root.querySelector("[data-pa-situation]");
    const intentionInput = root.querySelector("[data-pa-intention]");
    const actionInput = root.querySelector("[data-pa-action]");
    const contextDetails = root.querySelector("[data-pa-context]");
    const saveButton = root.querySelector("[data-pa-save]");
    const cancelButton = root.querySelector("[data-pa-cancel]");
    const list = root.querySelector("[data-pa-items]");
    const count = root.querySelector("[data-pa-count]");
    const feedback = root.querySelector("[data-pa-feedback]");
    const downloadButton = root.querySelector("[data-pa-download]") || document.querySelector("#siteBackupDialog [data-pa-download]");
    const jsonDownloadButton = root.querySelector("[data-pa-download-json]") || document.querySelector("#siteBackupDialog [data-pa-download-json]");
    const restoreInput = root.querySelector("[data-pa-restore]") || document.querySelector("#siteBackupDialog [data-pa-restore]");
    if (![form, titleInput, textInput, situationInput, intentionInput, actionInput, saveButton, cancelButton, list, count, feedback, downloadButton, restoreInput].every(Boolean)) return;

    let editingId = null;
    const optionalContext = function () {
      const fields = { situation: situationInput, intention: intentionInput, action: actionInput };
      const notes = {};
      Object.keys(fields).forEach(function (name) {
        const value = fields[name].value.trim();
        if (value) notes[name] = value.slice(0, name === "intention" ? 6000 : 3000);
      });
      return notes;
    };
    function backupStatus(message, error) {
      const target = document.getElementById("personalBackupStatus");
      if (!target) { status(message, error); return; }
      target.textContent = message || "";
      target.dataset.error = error ? "true" : "false";
    }
    function status(message, error) {
      feedback.textContent = message || "";
      feedback.dataset.error = error ? "true" : "false";
    }
    function clearEditor() {
      editingId = null;
      form.reset();
      if (contextDetails) contextDetails.open = true;
      saveButton.textContent = "Add affirmation";
      cancelButton.hidden = true;
    }
    function render() {
      const entries = readEntries();
      list.replaceChildren();
      if (entries === null) {
        count.textContent = "—";
        downloadButton.disabled = true;
        if (jsonDownloadButton) jsonDownloadButton.disabled = true;
        status("Saved affirmations could not be read. Please check this browser's site-data settings.", true);
        return;
      }
      count.textContent = String(entries.length);
      downloadButton.disabled = entries.length === 0;
      if (jsonDownloadButton) jsonDownloadButton.disabled = entries.length === 0;
      if (!entries.length) {
        const empty = document.createElement("p");
        empty.className = "personalized-empty";
        empty.textContent = "Your saved affirmations will appear here.";
        list.appendChild(empty);
      }
      entries.slice().reverse().forEach(function (entry, index) {
        const article = document.createElement("article");
        article.className = "personalized-item";
        article.dataset.personalAffirmationId = entry.id;
        const heading = document.createElement("h4");
        heading.textContent = entry.title || "Affirmation " + (entries.length - index);
        const text = document.createElement("p");
        text.textContent = entry.text;
        const optionalFields = [
          ["My situation", entry.situation],
          ["My intention", entry.intention],
          ["Meaningful action", entry.action]
        ].filter(function (pair) { return !!pair[1]; });
        const notes = document.createElement("details");
        notes.className = "pa-saved-context";
        if (optionalFields.length) {
          const summary = document.createElement("summary");
          summary.textContent = "View my situation, intention & action";
          notes.appendChild(summary);
          optionalFields.forEach(function (pair) {
            const row = document.createElement("div");
            row.className = "pa-saved-context-row";
            const key = document.createElement("strong");
            key.textContent = pair[0];
            const value = document.createElement("p");
            value.textContent = pair[1];
            row.append(key, value);
            notes.appendChild(row);
          });
        }
        const actions = document.createElement("div");
        actions.className = "personalized-item-actions";
        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Edit";
        edit.setAttribute("aria-label", "Edit " + heading.textContent);
        edit.addEventListener("click", function () {
          document.dispatchEvent(new CustomEvent("innerdivine:edit-personal"));
          editingId = entry.id;
          titleInput.value = entry.title;
          textInput.value = entry.text;
          situationInput.value = entry.situation || "";
          if (intentionInput.dataset.combined === "true") {
            intentionInput.value = [entry.intention, entry.action].filter(Boolean).join("\n");
            actionInput.value = "";
          } else {
            intentionInput.value = entry.intention || "";
            actionInput.value = entry.action || "";
          }
          if (contextDetails) contextDetails.open = true;
          saveButton.textContent = "Save changes";
          cancelButton.hidden = false;
          form.scrollIntoView({ behavior: "smooth", block: "center" });
          textInput.focus();
          status("Editing this affirmation. Save changes when ready.", false);
        });
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Delete";
        remove.setAttribute("aria-label", "Delete " + heading.textContent);
        remove.addEventListener("click", async function () {
          if (!window.confirm("Delete this affirmation from this browser?")) return;
          const current = readEntries();
          if (current === null || !await saveEntries(current.filter(function (x) { return x.id !== entry.id; }))) {
            status("Could not delete the affirmation. Browser storage may be unavailable.", true);
            return;
          }
          if (editingId === entry.id) clearEditor();
          render();
          status("Affirmation deleted from this browser.", false);
          document.dispatchEvent(new CustomEvent("innerdivine:personal-saved"));
        });
        actions.append(edit, remove);
        article.append(heading, text);
        // Creation context is displayed through the Reflect action, not in the affirmation list.
        if (optionalFields.length && !intentionInput.dataset.combined) article.appendChild(notes);
        article.appendChild(actions);
        list.appendChild(article);
      });
    }
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const text = textInput.value.trim();
      if (!text) {
        textInput.focus();
        status("Please write an affirmation before saving.", true);
        return;
      }
      const current = readEntries();
      if (current === null) {
        status("Browser storage is unavailable. Your entry was not saved.", true);
        return;
      }
      const context = optionalContext();
      if (editingId) {
        const index = current.findIndex(function (x) { return x.id === editingId; });
        if (index === -1) {
          status("This entry no longer exists. Cancel editing and try again.", true);
          return;
        }
        const next = { ...current[index], title: titleInput.value.trim(), text };
        ["situation", "intention", "action"].forEach(function (field) {
          if (context[field]) next[field] = context[field];
          else delete next[field];
        });
        current[index] = next;
      } else {
        current.push({ id: newId(), title: titleInput.value.trim(), text, createdAt: new Date().toISOString(), ...context });
      }
      if (!await saveEntries(current)) {
        status("Could not save. Browser storage may be blocked or full. Try downloading a backup.", true);
        return;
      }
      clearEditor();
      render();
      status("Saved privately on this device.", false);
      setTimeout(function () { if (feedback.textContent === "Saved privately on this device.") status("", false); }, 4500);
      document.dispatchEvent(new CustomEvent("innerdivine:personal-saved", { detail: { source: "editor" } }));
    });
    cancelButton.addEventListener("click", function () {
      clearEditor();
      status("Editing canceled.", false);
    });
    // Encrypted backups and restores are handled by the shared My Space dialog.
    downloadButton.addEventListener("click", () => SpaceData.open({privacy:true}));
    if(jsonDownloadButton)jsonDownloadButton.addEventListener("click", () => SpaceData.open({privacy:true}));
    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEY) render();
    });
    render();
  });
})();
