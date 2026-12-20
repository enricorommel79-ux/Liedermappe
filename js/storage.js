/* ==========================================================================
   HILFSFUNKTIONEN, BEGRIFFE & SPEICHER
   ========================================================================== */
function initFooterLabels() {
  const versionEl = document.getElementById("app-version");
  if (versionEl) versionEl.textContent = `Version ${APP_VERSION_NAME}`;

  const creditsEl = document.getElementById("app-credits");
  if (creditsEl) {
    creditsEl.textContent = `© ${new Date().getFullYear()} Enrico Rommel · Erstellt für die Jugend Lintorf`;
  }
}

initFooterLabels();

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getKnownSectionKeywords() {
  return Object.keys(CUSTOM_SECTION_MAPPINGS)
    .map((k) => k.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
}

function normalizeProLabel(rawLabel, fallbackIndex = 0) {
  const clean = String(rawLabel || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) {
    return `Teil ${fallbackIndex + 1}`;
  }

  const keysPattern = getKnownSectionKeywords().map(escapeRegExp).join("|");
  if (keysPattern) {
    const regex = new RegExp(`^(?:${keysPattern})(?:\\s+(.+))?$`, "i");
    const match = clean.match(regex);
    if (match) {
      const matchedKey = clean
        .slice(0, clean.length - (match[1] ? match[1].length : 0))
        .trim()
        .toLowerCase();
      const targetBase = CUSTOM_SECTION_MAPPINGS[matchedKey] || clean;
      const suffix = (match[1] || "").trim();
      return suffix ? `${targetBase} ${suffix}` : targetBase;
    }
  }

  return clean;
}

function extractSheetId(rawValue) {
  const trimmed = (rawValue || "").trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
}

function getSavedSheetId() {
  try {
    return (localStorage.getItem(STORAGE_KEY_SHEET_ID) || "").trim();
  } catch (_) {
    return "";
  }
}

async function saveSheetIdToCache(sheetId) {
  const cleanId = extractSheetId(sheetId);
  if (!cleanId) return;

  try {
    localStorage.setItem(STORAGE_KEY_SHEET_ID, cleanId);
  } catch (err) {
    console.warn("Konnte Sheet-ID nicht in localStorage speichern:", err);
  }

  if ("caches" in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(
        "/__liedermappe_sheet_id__",
        new Response(JSON.stringify({ sheetId: cleanId, savedAt: Date.now() }), {
          headers: { "Content-Type": "application/json" },
        })
      );
    } catch (err) {
      console.warn("Cache Storage nicht verfügbar:", err);
    }
  }
}

function getSavedWebappUrl() {
  try {
    return (localStorage.getItem(STORAGE_KEY_WEBAPP_URL) || "").trim();
  } catch (_) {
    return "";
  }
}

function saveWebappUrl(url) {
  try {
    localStorage.setItem(STORAGE_KEY_WEBAPP_URL, url.trim());
  } catch (_) {}
}

function getSavedPenAuth() {
  try {
    return localStorage.getItem(STORAGE_KEY_PEN_AUTH) === "1";
  } catch (_) {
    return false;
  }
}

async function savePenAuthState(isAuthenticated) {
  try {
    localStorage.setItem(STORAGE_KEY_PEN_AUTH, isAuthenticated ? "1" : "0");
  } catch (err) {
    console.warn("Konnte Anmeldestatus nicht speichern:", err);
  }

  if ("caches" in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(
        PEN_AUTH_CACHE_KEY,
        new Response(
          JSON.stringify({ authenticated: Boolean(isAuthenticated), savedAt: Date.now() }),
          { headers: { "Content-Type": "application/json" } }
        )
      );
    } catch (_) {}
  }
}

function showCopyFeedback(message, isError = false) {
  if (!copyAppsScriptFeedbackEl) return;
  copyAppsScriptFeedbackEl.textContent = message;
  copyAppsScriptFeedbackEl.classList.toggle("is-error", isError);
  copyAppsScriptFeedbackEl.classList.remove("hidden");

  if (copyFeedbackTimeoutId) {
    window.clearTimeout(copyFeedbackTimeoutId);
  }
  copyFeedbackTimeoutId = window.setTimeout(() => {
    copyAppsScriptFeedbackEl.classList.add("hidden");
  }, 2200);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } finally {
    document.body.removeChild(textarea);
  }
}

async function shareSongText(song) {
  if (!song || !song.title) return;

  const title = String(song.title).trim();
  const lyrics = String(song.lyrics || "").trim();
  const sharePayloadText = lyrics ? `${title}\n\n${lyrics}` : title;

  if (navigator.share) {
    try {
      await navigator.share({ title, text: sharePayloadText });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }

  try {
    if (await copyTextToClipboard(sharePayloadText)) {
      window.alert("Liedtitel und Liedtext wurden in die Zwischenablage kopiert.");
    }
  } catch (err) {
    console.warn("Teilen/Kopieren fehlgeschlagen:", err);
  }
}

function setupClearableInputs() {
  const fields = document.querySelectorAll(
    'input[type="search"], input[type="text"], input[type="url"], textarea.section-textarea'
  );

  fields.forEach((field) => {
    if (field.dataset.clearableInit === "1") return;
    field.dataset.clearableInit = "1";

    const isTextarea = field.tagName === "TEXTAREA";
    const usesSubtleBg = field.id !== "song-search";

    const wrap = document.createElement("div");
    wrap.className = "clearable-input-wrap";
    if (isTextarea) wrap.classList.add("is-textarea");
    if (usesSubtleBg) wrap.classList.add("is-subtle-field");

    field.parentNode.insertBefore(wrap, field);
    wrap.appendChild(field);

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "input-clear-btn";
    clearBtn.hidden = true;
    clearBtn.setAttribute("aria-label", "Eingabe löschen");
    clearBtn.title = "Eingabe löschen";
    clearBtn.innerHTML = getSvgIcon("close");

    const syncVisibility = () => {
      clearBtn.hidden = field.value.length === 0;
    };

    clearBtn.addEventListener("click", () => {
      field.value = "";
      syncVisibility();
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    });

    field.addEventListener("input", syncVisibility);
    field.addEventListener("change", syncVisibility);

    wrap.appendChild(clearBtn);
    syncVisibility();
  });
}

async function fetchScriptUrlFromSettings(sheetId) {
  const cleanId = String(sheetId || "").trim();
  if (!cleanId) return "";

  const url =
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}` +
    `/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("Einstellungen")}&t=${Date.now()}`;

  const res = await fetch(url);
  const raw = await res.text();
  const match = raw.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?$/);
  if (!match) return "";

  const json = JSON.parse(match[1]);
  const rows = json?.table?.rows || [];
  // Zeile 2 (Index 1), Spalte B (Index 1)
  const cellB2 = rows?.[1]?.c?.[1]?.v;
  return String(cellB2 || "").trim();
}

setupClearableInputs();