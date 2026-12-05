const STORAGE_KEY_SHEET_ID = "liedermappe_sheet_id_v1";
const STORAGE_KEY_SECTION_COLORS = "liedermappe_section_colors_v2";
const STORAGE_KEY_WEBAPP_URL = "liedermappe_webapp_url_v1";
const STORAGE_KEY_PEN_AUTH = "liedermappe_pen_auth_v1";
const STORAGE_KEY_SETLIST = "liedermappe_setlist_v1";
const CACHE_NAME = "liedermappe-sheet-cache-v1";
const PEN_AUTH_CACHE_KEY = "/__liedermappe_pen_auth__";
const SHEET_GID = "";
const AUTO_SYNC_INTERVAL_MS = 15000;

const APP_VERSION_NAME = "V1.0.1-Beta";

const APPS_SCRIPT_CODE = `function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "Keine POST-Daten empfangen." });
    }

    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheets()[0];
    const action = String(data.action || "save").trim().toLowerCase();

    // 1. Setliste in Zelle D1 (Zeile 1, Spalte 4) speichern oder leeren
    if (action === "setlist") {
      const titles = Array.isArray(data.titles)
        ? data.titles.map((t) => String(t || "").trim()).filter(Boolean)
        : [];
      sheet.getRange(1, 4).setValue(titles.join(", "));
      return jsonResponse({ ok: true, action: "setlist", count: titles.length });
    }

    const songTitle = String(data.title || "").trim();
    if (!songTitle) {
      return jsonResponse({ ok: false, error: "Kein Liedtitel angegeben." });
    }

    const lastRow = sheet.getLastRow();
    let matchedRowIndex = -1;

    if (lastRow >= 2) {
      const titlesRange = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      const targetLower = songTitle.toLowerCase();

      for (let i = 0; i < titlesRange.length; i++) {
        const currentTitle = String(titlesRange[i][0] || "").trim();
        if (currentTitle.toLowerCase() === targetLower) {
          matchedRowIndex = i + 2;
          break;
        }
      }
    }

    // 2. Lied in Spalte A bis C komplett löschen (Spalte D bleibt unberührt)
    if (action === "delete") {
      if (matchedRowIndex !== -1) {
        const rangeAC = sheet.getRange(matchedRowIndex, 1, 1, 3);
        rangeAC.clearContent();
        rangeAC.deleteCells(SpreadsheetApp.Dimension.ROWS);
        return jsonResponse({ ok: true, action: "delete", title: songTitle });
      }
      return jsonResponse({ ok: false, error: "Lied im Sheet nicht gefunden." });
    }

    // 3. Lied speichern (aktualisieren oder als neues Lied in die nächste freie A-Zeile)
    const newLyrics = String(data.lyrics || "");

    if (matchedRowIndex !== -1) {
      sheet.getRange(matchedRowIndex, 1).setValue(songTitle);
      sheet.getRange(matchedRowIndex, 2).setValue(newLyrics);
      return jsonResponse({
        ok: true,
        action: "update",
        row: matchedRowIndex,
        title: songTitle,
      });
    }

    // Nächste freie Zeile in Spalte A ermitteln (ab Zeile 2)
    let targetRow = 2;
    if (lastRow >= 2) {
      const colAValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      let lastSongRow = 1;
      for (let i = 0; i < colAValues.length; i++) {
        if (String(colAValues[i][0] || "").trim() !== "") {
          lastSongRow = i + 2;
        }
      }
      targetRow = lastSongRow + 1;
    }

    sheet.getRange(targetRow, 1).setValue(songTitle);
    sheet.getRange(targetRow, 2).setValue(newLyrics);

    return jsonResponse({
      ok: true,
      action: "create",
      row: targetRow,
      title: songTitle,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

function doGet() {
  return jsonResponse({ ok: true, service: "Liedermappe Apps Script Web-App" });
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}`;

const pageTitleEl = document.getElementById("page-title");
const navButtons = Array.from(document.querySelectorAll(".nav-btn[data-target]"));
const pageViews = {
  "view-pen": document.getElementById("view-pen"),
  "view-home": document.getElementById("view-home"),
  "view-setlist": document.getElementById("view-setlist"),
  "view-settings": document.getElementById("view-settings"),
};

const VIEW_TITLES = {
  "view-pen": "Bearbeiten",
  "view-home": "Liedermappe",
  "view-setlist": "Setliste",
  "view-settings": "Einstellungen",
};

// Liederliste & Liedtext
const songListEl = document.getElementById("song-list");
const songSearchEl = document.getElementById("song-search");
const lyricsViewEl = document.getElementById("lyrics-view");
const backBtn = document.getElementById("back-btn");
const shareSongBtn = document.getElementById("share-song-btn");
const songTitleEl = document.getElementById("song-title");
const songLyricsEl = document.getElementById("song-lyrics");
const reloadBtn = document.getElementById("reload-btn");

// Setliste
const setlistSongListEl = document.getElementById("setlist-song-list");
const setlistStatusEl = document.getElementById("setlist-status");
const setlistLyricsViewEl = document.getElementById("setlist-lyrics-view");
const setlistBackBtn = document.getElementById("setlist-back-btn");
const setlistShareSongBtn = document.getElementById("setlist-share-song-btn");
const setlistSongTitleEl = document.getElementById("setlist-song-title");
const setlistSongLyricsEl = document.getElementById("setlist-song-lyrics");

// Einstellungen: Sheet-ID & Abschnitts-Farben
const sheetIdInputEl = document.getElementById("sheet-id-input");
const saveSheetIdBtn = document.getElementById("save-sheet-id-btn");
const modalErrorEl = document.getElementById("modal-error");
const sectionColorsListEl = document.getElementById("section-colors-list");
const sectionColorModalEl = document.getElementById("section-color-modal");
const sectionColorModalBackdropEl = document.getElementById("section-color-modal-backdrop");
const sectionColorModalCloseBtn = document.getElementById("section-color-modal-close");
const sectionColorModalTitleEl = document.getElementById("section-color-modal-title");
const sectionColorModalGridEl = document.getElementById("section-color-modal-grid");
const toggleAllSectionHlBtn = document.getElementById("toggle-all-section-hl-btn");

// Bearbeiten-Ansicht: Anleitung, Code-Kopie, Anmeldung, Neues Lied & Abschnitte

const penIntroCardEl = document.getElementById("pen-intro-card");
const copyAppsScriptBtn = document.getElementById("copy-apps-script-btn");
const copyAppsScriptFeedbackEl = document.getElementById("copy-apps-script-feedback");
const penLoginFormEl = document.getElementById("pen-login-form");
const penWebappUrlInputEl = document.getElementById("pen-webapp-url-input");
const penLoginErrorEl = document.getElementById("pen-login-error");

const penEditorAreaEl = document.getElementById("pen-editor-area");
const penSongSelectCardEl = document.getElementById("pen-song-select-card");
const newSongBtn = document.getElementById("new-song-btn");
const penLogoutBtn = document.getElementById("pen-logout-btn");
const penSongPickerBtn = document.getElementById("pen-song-picker-btn");
const penSongPickerLabelEl = document.getElementById("pen-song-picker-label");
const penSongModalEl = document.getElementById("pen-song-modal");
const penSongModalBackdropEl = document.getElementById("pen-song-modal-backdrop");
const penSongModalCloseBtn = document.getElementById("pen-song-modal-close");
const penSongModalSearchEl = document.getElementById("pen-song-modal-search");
const penSongModalListEl = document.getElementById("pen-song-modal-list");
const penStatusEl = document.getElementById("pen-status");

const newSongModalEl = document.getElementById("new-song-modal");
const newSongModalBackdropEl = document.getElementById("new-song-modal-backdrop");
const newSongModalCloseBtn = document.getElementById("new-song-modal-close");
const newSongModalErrorEl = document.getElementById("new-song-modal-error");
const newSongTitleInputEl = document.getElementById("new-song-title-input");
const createSongDraftBtn = document.getElementById("create-song-draft-btn");
const editorSaveStatusEl = document.getElementById("editor-save-status");

const editingSongTitleEl = document.getElementById("editing-song-title");
const arrangementBarEl = document.getElementById("arrangement-bar");
const arrangementChipsEl = document.getElementById("arrangement-chips");
const resetArrangementBtn = document.getElementById("reset-arrangement-btn");
const addSectionBtn = document.getElementById("add-section-btn");

const sectionEditorPanelEl = document.getElementById("section-editor-panel");
const sectionLabelInputEl = document.getElementById("section-label-input");
const sectionBodyTextareaEl = document.getElementById("section-body-textarea");

const deleteSongBtn = document.getElementById("delete-song-btn");
const cancelSheetEditBtn = document.getElementById("cancel-sheet-edit-btn");
const saveSheetOrderBtn = document.getElementById("save-sheet-order-btn");

const SECTION_HEADING_REGEX =
  /^(?:vers|strophe|pre-?chorus|chorus|refrain|bridge|intro|outro|interlude|tag|coda|part)\b.*$/i;

const COLOR_OPTIONS = [
  { key: "c1", label: "Gelb" },
  { key: "c2", label: "Mintgrün" },
  { key: "c3", label: "Blau" },
  { key: "c4", label: "Flieder" },
  { key: "c5", label: "Rosa" },
  { key: "c6", label: "Pfirsich" },
  { key: "c7", label: "Rot" },
  { key: "c8", label: "Türkis" },
  { key: "c9", label: "Limette" },
  { key: "c10", label: "Sand" },
];

const SECTION_TYPE_DEFS = [
  { id: "verse", label: "Vers / Strophe", defaultColor: "c3", pattern: /^(?:vers|strophe)\b/i },
  { id: "prechorus", label: "Pre-Chorus", defaultColor: "c7", pattern: /^pre-?chorus\b/i },
  { id: "chorus", label: "Chorus / Refrain", defaultColor: "c7", pattern: /^(?:chorus|refrain)\b/i },
  { id: "bridge", label: "Bridge", defaultColor: "c4", pattern: /^bridge\b/i },
  { id: "intro", label: "Intro", defaultColor: "c2", pattern: /^intro\b/i },
  { id: "outro", label: "Outro", defaultColor: "c8", pattern: /^outro\b/i },
  { id: "interlude", label: "Interlude", defaultColor: "c9", pattern: /^interlude\b/i },
  { id: "tag", label: "Tag / Coda", defaultColor: "c5", pattern: /^(?:tag|coda)\b/i },
  { id: "part", label: "Part", defaultColor: "c1", pattern: /^part\b/i },
];

let allSongs = [];
let activeSong = null;
let activeSetlistSong = null;
let isClosingSong = false;
let isClosingSetlistSong = false;
let sectionColorState = loadSectionColorState();

let activeWebappUrl = getSavedWebappUrl();
let isPenAuthenticated = getSavedPenAuth() && Boolean(activeWebappUrl);
let setlistTitles = loadSavedSetlist();
let setlistSyncVersion = 0;
let editingSong = null;
let isCreatingNewSong = false;
let currentSections = [];
let currentOrderIndices = [];
let selectedSectionIdx = 0;
let copyFeedbackTimeoutId = null;
let autoSyncTimerId = null;
let activeColorPickerTypeId = null;

/* ==========================================================================
   HILFSFUNKTIONEN & CACHE-SPEICHER
   ========================================================================== */

function updateAppVersionLabel() {
  const versionEl = document.getElementById("app-version");
  if (!versionEl) return;
  versionEl.textContent = `Version ${APP_VERSION_NAME}`;
}

updateAppVersionLabel();

   function updateAppCreditsYear() {
  const creditsEl = document.getElementById("app-credits");
  if (!creditsEl) return;
  const year = new Date().getFullYear();
  creditsEl.textContent = `© ${year} Enrico Rommel · Erstellt für die Jugend Lintorf`;
}

updateAppCreditsYear();

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractSheetId(rawValue) {
  const trimmed = (rawValue || "").trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
}

function getSavedSheetId() {
  try {
    return (localStorage.getItem(STORAGE_KEY_SHEET_ID) || "").trim();
  } catch (err) {
    console.warn("localStorage nicht verfügbar:", err);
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
      const response = new Response(JSON.stringify({ sheetId: cleanId, savedAt: Date.now() }), {
        headers: { "Content-Type": "application/json" },
      });
      await cache.put("/__liedermappe_sheet_id__", response);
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
  const value = isAuthenticated ? "1" : "0";
  try {
    localStorage.setItem(STORAGE_KEY_PEN_AUTH, value);
  } catch (err) {
    console.warn("Konnte Anmeldestatus nicht in localStorage speichern:", err);
  }

  if ("caches" in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const response = new Response(
        JSON.stringify({ authenticated: Boolean(isAuthenticated), savedAt: Date.now() }),
        { headers: { "Content-Type": "application/json" } }
      );
      await cache.put(PEN_AUTH_CACHE_KEY, response);
    } catch (err) {
      console.warn("Cache Storage für Anmeldestatus fehlgeschlagen:", err);
    }
  }
}

function normalizeSetlistTitles(list) {
  const seen = new Set();
  const result = [];
  (Array.isArray(list) ? list : []).forEach((item) => {
    const clean = String(item || "").trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  });
  return result;
}

function isSongInSetlist(title) {
  const key = String(title || "").trim().toLowerCase();
  if (!key) return false;
  return setlistTitles.some((t) => t.trim().toLowerCase() === key);
}

function parseSetlistRowValue(rawValue) {
  return normalizeSetlistTitles(String(rawValue || "").split(","));
}

function loadSavedSetlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETLIST);
    const parsed = raw ? JSON.parse(raw) : [];
    return normalizeSetlistTitles(parsed);
  } catch (_) {
    return [];
  }
}

function saveSetlistLocal(titles) {
  try {
    localStorage.setItem(STORAGE_KEY_SETLIST, JSON.stringify(titles));
  } catch (_) {}
}

function setSetlistStatus(message, isError = false) {
  if (!setlistStatusEl) return;
  setlistStatusEl.textContent = message || "";
  setlistStatusEl.classList.toggle("is-error", isError);
  setlistStatusEl.classList.toggle("hidden", !message);
}

/* ==========================================================================
   ZENTRALE SETLISTEN-SYNCHRONISATION (STERNCHEN <-> KREUZ <-> SHEET D1)
   ========================================================================== */
async function syncSetlistChange(nextTitles, statusMessage = "") {
  const cleaned = normalizeSetlistTitles(nextTitles);
  const currentVersion = ++setlistSyncVersion;

  setlistTitles = cleaned;
  saveSetlistLocal(cleaned);

  if (activeSetlistSong && !isSongInSetlist(activeSetlistSong.title)) {
    resetSetlistSelection();
    setlistSongTitleEl.textContent = "Wähle ein Lied aus";
    setlistSongLyricsEl.textContent =
      "Klicke links auf einen Song aus der Setliste, um den Liedtext zu öffnen.";
    setlistLyricsViewEl?.classList.remove("open", "song-opening", "song-closing");
  }

  renderSongButtons(songSearchEl ? songSearchEl.value : "");
  renderSetlistView();
  if (statusMessage) {
    setSetlistStatus(statusMessage, false);
  }

  if (!isPenAuthenticated || !activeWebappUrl) {
    return true;
  }

  try {
    await fetch(activeWebappUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "setlist",
        titles: cleaned,
      }),
    });
    return true;
  } catch (err) {
    if (currentVersion === setlistSyncVersion) {
      console.warn("Setliste konnte nicht in D1 gespeichert werden:", err);
      setSetlistStatus("Hinweis: Sheet-Sync in D1 fehlgeschlagen, lokal gespeichert.", true);
    }
    return false;
  }
}

function toggleSongInSetlist(title) {
  if (!isPenAuthenticated) return;
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) return;

  const exists = isSongInSetlist(cleanTitle);
  const nextTitles = exists
    ? setlistTitles.filter((t) => t.trim().toLowerCase() !== cleanTitle.toLowerCase())
    : [...setlistTitles, cleanTitle];

  syncSetlistChange(nextTitles);
}

function removeSongFromSetlist(title) {
  if (!isPenAuthenticated) return;
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) return;

  const nextTitles = setlistTitles.filter(
    (t) => t.trim().toLowerCase() !== cleanTitle.toLowerCase()
  );
syncSetlistChange(nextTitles, "");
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

/* ==========================================================================
   ABSCHNITTS-FARBEN (PRO ABSCHNITTSTYP: VERS BLAU, CHORUS ROT ETC.)
   ========================================================================== */
function buildDefaultSectionColorState() {
  const colors = {};
  SECTION_TYPE_DEFS.forEach((def) => {
    colors[def.id] = def.defaultColor;
  });
  return { enabled: true, colors };
}

function loadSectionColorState() {
  const defaults = buildDefaultSectionColorState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SECTION_COLORS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const state = {
      enabled: parsed.enabled !== false,
      colors: { ...defaults.colors },
    };
    SECTION_TYPE_DEFS.forEach((def) => {
      if (parsed.colors && typeof parsed.colors[def.id] === "string") {
        state.colors[def.id] = parsed.colors[def.id];
      } else if (parsed.types && parsed.types[def.id] && typeof parsed.types[def.id].color === "string") {
        state.colors[def.id] = parsed.types[def.id].color;
      }
    });
    return state;
  } catch (err) {
    console.warn("Konnte Abschnitts-Farben nicht laden:", err);
    return defaults;
  }
}

function saveSectionColorState() {
  try {
    localStorage.setItem(STORAGE_KEY_SECTION_COLORS, JSON.stringify(sectionColorState));
  } catch (err) {
    console.warn("Konnte Abschnitts-Farben nicht speichern:", err);
  }
}

function getSectionTypeId(labelText) {
  const trimmed = String(labelText || "").trim();
  for (const def of SECTION_TYPE_DEFS) {
    if (def.pattern.test(trimmed)) {
      return def.id;
    }
  }
  return null;
}

function getSectionHighlightColor(labelText) {
  if (!sectionColorState.enabled) return null;
  const typeId = getSectionTypeId(labelText);
  if (!typeId) return null;
  return sectionColorState.colors[typeId] || null;
}

function isRecognizedSectionHeading(line, prevLine = "", nextLine = "", isFirstLine = false) {
  const trimmed = String(line || "").trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 40 &&
    !trimmed.endsWith(",") &&
    !trimmed.endsWith(".") &&
    SECTION_HEADING_REGEX.test(trimmed) &&
    (isFirstLine || prevLine.trim() === "" || nextLine.trim().length > 0)
  );
}

async function shareSongText(song) {
  if (!song || !song.title) return;

  const title = String(song.title).trim();
  const lyrics = String(song.lyrics || "").trim();
  const sharePayloadText = lyrics ? `${title}\n\n${lyrics}` : title;

  if (navigator.share) {
    try {
      await navigator.share({
        title: title,
        text: sharePayloadText,
      });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return;
      }
    }
  }

  try {
    const copied = await copyTextToClipboard(sharePayloadText);
    if (copied) {
      window.alert("Liedtitel und Liedtext wurden in die Zwischenablage kopiert.");
    }
  } catch (err) {
    console.warn("Teilen/Kopieren fehlgeschlagen:", err);
  }
}

function renderHighlightedLyricsInto(targetEl, lyricsText) {
  const rawText = String(lyricsText || "");
  if (!sectionColorState.enabled) {
    targetEl.textContent = rawText;
    return;
  }

  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const htmlLines = lines.map((line, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    const nextLine = i < lines.length - 1 ? lines[i + 1] : "";
    const isHeading = isRecognizedSectionHeading(line, prevLine, nextLine, i === 0);

    if (!isHeading) {
      return escapeHtml(line);
    }

    const trimmed = line.trim();
    const color = getSectionHighlightColor(trimmed);
    if (!color) {
      return escapeHtml(line);
    }

    const leadingSpace = (line.match(/^\s*/) || [""])[0];
    return `${leadingSpace}<mark class="word-hl" data-color="${color}">${escapeHtml(trimmed)}</mark>`;
  });

  targetEl.innerHTML = htmlLines.join("\n");
}

function renderHighlightedLyrics(lyricsText) {
  renderHighlightedLyricsInto(songLyricsEl, lyricsText);
  if (activeSetlistSong) {
    renderHighlightedLyricsInto(setlistSongLyricsEl, activeSetlistSong.lyrics);
  }
}

function refreshLiveHighlights() {
  if (activeSong) {
    renderHighlightedLyricsInto(songLyricsEl, activeSong.lyrics);
  }
  if (activeSetlistSong) {
    renderHighlightedLyricsInto(setlistSongLyricsEl, activeSetlistSong.lyrics);
  }
  if (editingSong && currentSections.length > 0) {
    renderArrangementChips();
  }
}

function openSectionColorModal(typeDef) {
  if (!sectionColorModalEl || !sectionColorModalGridEl || !typeDef) return;
  activeColorPickerTypeId = typeDef.id;
  const currentColor = sectionColorState.colors[typeDef.id] || typeDef.defaultColor;

  if (sectionColorModalTitleEl) {
    sectionColorModalTitleEl.textContent = `Farbe für ${typeDef.label}`;
  }

  sectionColorModalGridEl.innerHTML = "";

  COLOR_OPTIONS.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-modal-option";
    btn.dataset.color = opt.key;
    if (sectionColorState.enabled && currentColor === opt.key) {
      btn.classList.add("is-selected");
    }

    const dot = document.createElement("span");
    dot.className = "color-modal-dot";
    dot.dataset.color = opt.key;

    const label = document.createElement("span");
    label.textContent = opt.label;

    btn.appendChild(dot);
    btn.appendChild(label);

    btn.addEventListener("click", () => {
      sectionColorState.enabled = true;
      sectionColorState.colors[typeDef.id] = opt.key;
      saveSectionColorState();
      renderSectionColorsSettings();
      refreshLiveHighlights();
      closeSectionColorModal();
    });

    sectionColorModalGridEl.appendChild(btn);
  });

  sectionColorModalEl.classList.remove("hidden");
}

function closeSectionColorModal() {
  sectionColorModalEl?.classList.add("hidden");
  activeColorPickerTypeId = null;
}

function renderSectionColorsSettings() {
  if (!sectionColorsListEl) return;
  sectionColorsListEl.innerHTML = "";

  SECTION_TYPE_DEFS.forEach((def) => {
    const currentColor = sectionColorState.colors[def.id] || def.defaultColor;
    const isActive = sectionColorState.enabled;

    const row = document.createElement("div");
    row.className = "section-color-row";
    row.classList.toggle("is-row-disabled", !isActive);

    const nameEl = document.createElement("span");
    nameEl.className = "section-color-name";
    nameEl.textContent = def.label;

    const colorBtn = document.createElement("button");
    colorBtn.type = "button";
    colorBtn.className = "section-color-pick-btn";
    colorBtn.dataset.color = currentColor;
    colorBtn.classList.toggle("is-inactive-color", !isActive);
    colorBtn.textContent = "Farbe wählen";
    colorBtn.addEventListener("click", () => openSectionColorModal(def));

    row.appendChild(nameEl);
    row.appendChild(colorBtn);
    sectionColorsListEl.appendChild(row);
  });

  if (toggleAllSectionHlBtn) {
    toggleAllSectionHlBtn.textContent = sectionColorState.enabled
      ? "Deaktivieren"
      : "Aktivieren";
    toggleAllSectionHlBtn.classList.toggle("is-disabled-state", !sectionColorState.enabled);
  }
}

/* ==========================================================================
   NAVIGATION & ANSICHTEN
   ========================================================================== */
function resetSongSelection() {
  activeSong = null;
  isClosingSong = false;
  songListEl?.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.remove("active");
  });
  shareSongBtn?.classList.remove("hidden");
}

function resetSetlistSelection() {
  activeSetlistSong = null;
  isClosingSetlistSong = false;
  setlistSongListEl?.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.remove("active");
  });
  shareSongBtn?.classList.remove("hidden");
}

function navigateTo(viewId) {
  if (!pageViews[viewId]) return;

  Object.entries(pageViews).forEach(([id, el]) => {
    if (!el) return;
    const isTarget = id === viewId;
    el.classList.toggle("active", isTarget);
    el.classList.toggle("hidden", !isTarget);
  });

  navButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.target === viewId);
  });

  if (pageTitleEl && VIEW_TITLES[viewId]) {
    pageTitleEl.textContent = VIEW_TITLES[viewId];
  }

  if (viewId === "view-home") {
    renderSongButtons(songSearchEl ? songSearchEl.value : "");
  }

  if (viewId === "view-setlist") {
    renderSetlistView();
  }

  if (viewId === "view-settings") {
    modalErrorEl?.classList.add("hidden");
    if (sheetIdInputEl) {
      sheetIdInputEl.value = getSavedSheetId();
    }
    renderSectionColorsSettings();
  }

  syncPenViewState();
}

/* ==========================================================================
   SHEET LADEN, LIEDER & SETLISTE ANZEIGEN
   ========================================================================== */
function buildSheetCsvUrl(sheetId, gid = "") {
  const base = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId.trim())}/export?format=csv`;
  return gid.trim() ? `${base}&gid=${encodeURIComponent(gid.trim())}` : base;
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        cell += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      row.push(cell);
      cell = "";
    } else if ((char === "\r" || char === "\n") && !insideQuotes) {
      if (char === "\r" && nextChar === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function openSong(song) {
  activeSong = song;
  isClosingSong = false;
  songTitleEl.textContent = song.title;
  renderHighlightedLyricsInto(songLyricsEl, song.lyrics);
  shareSongBtn?.classList.remove("hidden");

  songListEl.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.title === song.title);
  });

  if (window.matchMedia("(max-width: 1024px)").matches) {
    lyricsViewEl.classList.remove("song-closing");
    lyricsViewEl.classList.add("open", "song-opening");

    const editorContentEl = lyricsViewEl.querySelector(".editor-content");
    if (editorContentEl) editorContentEl.scrollTop = 0;

    window.setTimeout(() => {
      lyricsViewEl.classList.remove("song-opening");
    }, 260);
  }
}

function openSetlistSong(song) {
  activeSetlistSong = song;
  isClosingSetlistSong = false;
  setlistSongTitleEl.textContent = song.title;
  renderHighlightedLyricsInto(setlistSongLyricsEl, song.lyrics);
  setlistShareSongBtn?.classList.remove("hidden");

  setlistSongListEl?.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.title === song.title);
  });

  if (window.matchMedia("(max-width: 1024px)").matches && setlistLyricsViewEl) {
    setlistLyricsViewEl.classList.remove("song-closing");
    setlistLyricsViewEl.classList.add("open", "song-opening");

    const editorContentEl = setlistLyricsViewEl.querySelector(".editor-content");
    if (editorContentEl) editorContentEl.scrollTop = 0;

    window.setTimeout(() => {
      setlistLyricsViewEl.classList.remove("song-opening");
    }, 260);
  }
}

function closeMobileSong() {
  if (isClosingSong) return;

  resetSongSelection();

  if (!lyricsViewEl.classList.contains("open")) return;

  isClosingSong = true;
  lyricsViewEl.classList.remove("song-opening");
  lyricsViewEl.classList.add("song-closing");

  window.setTimeout(() => {
    lyricsViewEl.classList.remove("open", "song-closing");
    isClosingSong = false;
  }, 220);
}

function closeMobileSetlistSong() {
  if (isClosingSetlistSong || !setlistLyricsViewEl) return;

  resetSetlistSelection();

  if (!setlistLyricsViewEl.classList.contains("open")) return;

  isClosingSetlistSong = true;
  setlistLyricsViewEl.classList.remove("song-opening");
  setlistLyricsViewEl.classList.add("song-closing");

  window.setTimeout(() => {
    setlistLyricsViewEl.classList.remove("open", "song-closing");
    isClosingSetlistSong = false;
  }, 220);
}

function renderSetlistView() {
  const listEl = document.getElementById("setlist-song-list");
  if (!listEl) return;

  const songMap = new Map(
    (Array.isArray(allSongs) ? allSongs : []).map((s) => [s.title.trim().toLowerCase(), s])
  );

  const items = (Array.isArray(setlistTitles) ? setlistTitles : [])
    .map((rawTitle) => {
      const clean = String(rawTitle || "").trim();
      if (!clean) return null;
      return songMap.get(clean.toLowerCase()) || { title: clean, lyrics: "Liedtext wird geladen..." };
    })
    .filter(Boolean);

  listEl.innerHTML = "";

 if (items.length === 0) {
  listEl.textContent = "Keine Lieder vorhanden.";
  listEl.style.textAlign = "center";
  return;
}

listEl.style.textAlign = "";

  items.forEach((song) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-btn";
    if (activeSetlistSong && activeSetlistSong.title === song.title) {
      btn.classList.add("active");
    }

    const labelSpan = document.createElement("span");
    labelSpan.className = "song-btn-label";
    labelSpan.textContent = song.title;
    btn.appendChild(labelSpan);

    if (isPenAuthenticated) {
      const removeSpan = document.createElement("span");
      removeSpan.className = "setlist-remove-icon";
      removeSpan.setAttribute("role", "button");
      removeSpan.setAttribute("tabindex", "0");
      removeSpan.setAttribute("aria-label", `${song.title} aus Setliste entfernen`);
      removeSpan.title = "Aus Setliste entfernen";
      removeSpan.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      `;

      removeSpan.addEventListener("click", (e) => {
        e.stopPropagation();
        removeSongFromSetlist(song.title);
      });

      removeSpan.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          removeSongFromSetlist(song.title);
        }
      });

      btn.appendChild(removeSpan);
    }

    btn.addEventListener("click", () => {
      openSetlistSong(song, btn);
    });

    listEl.appendChild(btn);
  });
}

function renderSongButtons(filterQuery = "") {
  const normalized = filterQuery.trim().toLowerCase();
  const filtered = normalized
    ? allSongs.filter((song) => song.title.toLowerCase().includes(normalized))
    : allSongs;

  songListEl.innerHTML = "";

  if (filtered.length === 0) {
    songListEl.textContent = normalized
      ? "Kein passendes Lied gefunden."
      : "Keine Lieder in Spalte A gefunden.";
    return;
  }

  filtered.forEach((song) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-btn";
    btn.dataset.title = song.title;

    if (activeSong && song.title === activeSong.title) {
      btn.classList.add("active");
    }

    const labelSpan = document.createElement("span");
    labelSpan.className = "song-btn-label";
    labelSpan.textContent = song.title;
    btn.appendChild(labelSpan);

    btn.addEventListener("click", () => openSong(song));

    if (isPenAuthenticated) {
      const isStarred = isSongInSetlist(song.title);
      const starSpan = document.createElement("span");
      starSpan.className = "song-star-icon";
      starSpan.classList.toggle("is-starred", isStarred);
      starSpan.setAttribute("role", "button");
      starSpan.setAttribute("tabindex", "0");
      starSpan.setAttribute("aria-label", isStarred ? "Aus Setliste entfernen" : "Zur Setliste hinzufügen");
      starSpan.setAttribute("aria-pressed", String(isStarred));
      starSpan.title = isStarred ? "In Setliste (klicken zum Entfernen)" : "Zur Setliste hinzufügen";
      starSpan.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      `;

      const handleStarAction = (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSongInSetlist(song.title);
      };

      starSpan.addEventListener("click", handleStarAction);
      starSpan.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          handleStarAction(e);
        }
      });

      btn.appendChild(starSpan);
    }

    songListEl.appendChild(btn);
  });
}

async function loadSongs(silent = false) {
  const sheetId = getSavedSheetId();
  if (!sheetId) {
    songListEl.textContent = "Bitte unten rechts über das Zahnrad die Sheet-ID eingeben.";
    navigateTo("view-settings");
    return;
  }

  if (!silent && allSongs.length === 0) {
    songListEl.textContent = "Lade Lieder...";
  }
  const baseCsvUrl = buildSheetCsvUrl(sheetId, SHEET_GID);

  try {
    const url = `${baseCsvUrl}&t=${Date.now()}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP-Fehler ${response.status}`);
    }

    const csvText = await response.text();
    if (csvText.trim().startsWith("<!DOCTYPE html") || csvText.includes("<html")) {
      throw new Error("Sheet ist nicht öffentlich lesbar oder ID ist falsch.");
    }

    if ("caches" in window) {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(baseCsvUrl, new Response(csvText, {
          headers: { "Content-Type": "text/csv; charset=utf-8" },
        }));
      } catch (err) {
        console.warn("CSV-Cache fehlgeschlagen:", err);
      }
    }

    const rows = parseCSV(csvText);

    const rawCellD1 =
      rows.length >= 1 && Array.isArray(rows[0]) && rows[0].length > 3
        ? rows[0][3]
        : "";
    setlistTitles = parseSetlistRowValue(rawCellD1);
    saveSetlistLocal(setlistTitles);

    allSongs = rows
      .slice(1)
      .filter((row) => row[0] && row[0].trim() !== "")
      .map((row) => ({
        title: row[0].trim(),
        lyrics: (row[1] || "Kein Liedtext vorhanden.").trim(),
      }))
      .sort((a, b) => a.title.localeCompare(b.title, "de", { sensitivity: "base" }));

    if (activeSong) {
      const updatedActive = allSongs.find((s) => s.title === activeSong.title);
      if (updatedActive) {
        activeSong = updatedActive;
        songTitleEl.textContent = updatedActive.title;
        renderHighlightedLyricsInto(songLyricsEl, updatedActive.lyrics);
      } else {
        resetSongSelection();
        songTitleEl.textContent = "Wähle ein Lied aus";
        songLyricsEl.textContent = "Klicke links auf einen Song, um den Liedtext zu öffnen.";
        lyricsViewEl.classList.remove("open", "song-opening", "song-closing");
      }
    }

    if (activeSetlistSong) {
      const stillInSetlist = setlistTitles.some(
        (t) => t.trim().toLowerCase() === activeSetlistSong.title.trim().toLowerCase()
      );
      const updatedSetlistSong = stillInSetlist
        ? allSongs.find((s) => s.title === activeSetlistSong.title)
        : null;

      if (updatedSetlistSong) {
        activeSetlistSong = updatedSetlistSong;
        setlistSongTitleEl.textContent = updatedSetlistSong.title;
        renderHighlightedLyricsInto(setlistSongLyricsEl, updatedSetlistSong.lyrics);
      } else {
        resetSetlistSelection();
        setlistSongTitleEl.textContent = "Wähle ein Lied aus";
        setlistSongLyricsEl.textContent =
          "Klicke links auf einen Song aus der Setliste, um den Liedtext zu öffnen.";
        setlistLyricsViewEl?.classList.remove("open", "song-opening", "song-closing");
      }
    }

    renderSongButtons(songSearchEl ? songSearchEl.value : "");
    renderSetlistView();
    if (isPenAuthenticated) {
      populatePenSongSelect();
    }
  } catch (error) {
    console.error(error);
    if (!silent) {
      songListEl.textContent =
        "Fehler beim Laden. Prüfe Sheet-ID, Freigabe („Jeder mit dem Link: Betrachter“) und Konsole (F12).";
      songListEl.style.textAlign = "center";
    }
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
    clearBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    `;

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

setupClearableInputs();

async function handleSaveSheetId() {
  const cleanId = extractSheetId(sheetIdInputEl?.value || "");
  if (!cleanId) {
    modalErrorEl?.classList.remove("hidden");
    sheetIdInputEl?.focus();
    return;
  }

  modalErrorEl?.classList.add("hidden");
  await saveSheetIdToCache(cleanId);
  navigateTo("view-home");
  loadSongs();
}

/* ==========================================================================
   BEARBEITEN-ANSICHT (LOGIN, NEUES LIED, NAMEN, TEXTE & REIHENFOLGE)
   ========================================================================== */
function syncPenSongSelectCardVisibility() {
  if (!penSongSelectCardEl) return;
  const isModalOpen = newSongModalEl && !newSongModalEl.classList.contains("hidden");
  const isEditingActive =
    isPenAuthenticated && !isModalOpen && (isCreatingNewSong || Boolean(editingSong));
  penSongSelectCardEl.classList.toggle("hidden", isEditingActive);
}

   function setPenLoginError(message) {
  if (!penLoginErrorEl) return;
  penLoginErrorEl.textContent = message || "";
  penLoginErrorEl.classList.toggle("hidden", !message);
}

function setPenStatus(message, isError = false) {
  if (!penStatusEl) return;
  penStatusEl.textContent = message;
  penStatusEl.classList.toggle("is-error", isError);
  penStatusEl.classList.toggle("hidden", !message);
}

function syncPenViewState() {
  const isPenActiveView = pageViews["view-pen"]?.classList.contains("active");

  if (penLogoutBtn) {
    penLogoutBtn.classList.toggle("hidden", !(isPenActiveView && isPenAuthenticated));
  }
  if (penIntroCardEl) {
    penIntroCardEl.classList.toggle("hidden", isPenAuthenticated);
  }
  if (penLoginFormEl) {
    penLoginFormEl.classList.toggle("hidden", isPenAuthenticated);
  }
  if (penEditorAreaEl) {
    penEditorAreaEl.classList.toggle("hidden", !isPenAuthenticated);
  }
  if (newSongModalEl && !isPenAuthenticated) {
    newSongModalEl.classList.add("hidden");
  }
  if (penWebappUrlInputEl && !penWebappUrlInputEl.value) {
    penWebappUrlInputEl.value = getSavedWebappUrl();
  }
  if (isPenAuthenticated) {
    populatePenSongSelect();
  }
  renderSongButtons(songSearchEl ? songSearchEl.value : "");
  renderSetlistView();
  syncPenSongSelectCardVisibility();
}

function closeNewSongModal() {
  newSongModalEl?.classList.add("hidden");
  newSongModalErrorEl?.classList.add("hidden");
  if (!editingSong) {
    isCreatingNewSong = false;
  }
  syncPenSongSelectCardVisibility();
}

function setPenStatus(message, isError = false) {
  [penStatusEl, editorSaveStatusEl].forEach((el) => {
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("is-error", Boolean(message && isError));
    el.classList.toggle("hidden", !message);
  });
}

newSongModalCloseBtn?.addEventListener("click", closeNewSongModal);
newSongModalBackdropEl?.addEventListener("click", closeNewSongModal);
sectionColorModalBackdropEl?.addEventListener("click", closeSectionColorModal);
sectionColorModalCloseBtn?.addEventListener("click", closeSectionColorModal);

function openNewSongMode() {
  isCreatingNewSong = true;
  editingSong = null;
  currentSections = [];
  currentOrderIndices = [];
  selectedSectionIdx = 0;
  updatePenPickerLabel("");
  arrangementBarEl?.classList.add("hidden");
  setPenStatus("");
  newSongModalErrorEl?.classList.add("hidden");

  if (newSongTitleInputEl) {
    newSongTitleInputEl.value = "";
  }
  newSongModalEl?.classList.remove("hidden");
  syncPenSongSelectCardVisibility();
  window.setTimeout(() => {
    newSongTitleInputEl?.focus();
  }, 30);
}

function updatePenPickerLabel(title) {
  if (!penSongPickerLabelEl) return;
  const iconEl = document.getElementById("pen-song-picker-icon");
  const hasSong = Boolean(title && String(title).trim());

  penSongPickerLabelEl.textContent = hasSong ? title : "Lied wählen";
  if (iconEl) {
    iconEl.classList.toggle("hidden", hasSong);
  }
}

function renderPenSongModalList(filterQuery = "") {
  if (!penSongModalListEl) return;
  const normalized = filterQuery.trim().toLowerCase();
  const filtered = normalized
    ? allSongs.filter((song) => song.title.toLowerCase().includes(normalized))
    : allSongs;

  penSongModalListEl.innerHTML = "";

  if (filtered.length === 0) {
    const emptyEl = document.createElement("p");
    emptyEl.className = "song-picker-empty";
    emptyEl.textContent = normalized
      ? "Kein passendes Lied gefunden."
      : "Keine Lieder vorhanden.";
    penSongModalListEl.appendChild(emptyEl);
    return;
  }

  const selectedTitle = !isCreatingNewSong && editingSong ? editingSong.title : "";

  filtered.forEach((song) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-picker-item";
    btn.textContent = song.title;
    if (song.title === selectedTitle) {
      btn.classList.add("is-selected");
    }
    btn.addEventListener("click", () => {
      closePenSongModal();
      loadSongIntoPen(song.title);
    });
    penSongModalListEl.appendChild(btn);
  });
}

function openPenSongModal() {
  if (!penSongModalEl) return;
  if (penSongModalSearchEl) {
    penSongModalSearchEl.value = "";
  }
  renderPenSongModalList("");
  penSongModalEl.classList.remove("hidden");
  window.setTimeout(() => {
    penSongModalSearchEl?.focus();
  }, 30);
}

function closePenSongModal() {
  penSongModalEl?.classList.add("hidden");
}

function populatePenSongSelect() {
  const currentTitle = !isCreatingNewSong && editingSong ? editingSong.title : "";
  if (currentTitle && allSongs.some((s) => s.title === currentTitle)) {
    updatePenPickerLabel(currentTitle);
    if (currentSections.length === 0) {
      loadSongIntoPen(currentTitle);
    }
  } else if (!isCreatingNewSong) {
    updatePenPickerLabel("");
  }

  if (penSongModalEl && !penSongModalEl.classList.contains("hidden")) {
    renderPenSongModalList(penSongModalSearchEl ? penSongModalSearchEl.value : "");
  }
}

function syncSectionText(section) {
  if (!section) return "";
  const heading = (section.label || "").trim();
  const body = (section.body || "").trim();
  if (heading && body) return `${heading}\n${body}`;
  return heading || body;
}

function parseSongSections(lyricsText) {
  const lines = String(lyricsText || "").replace(/\r\n/g, "\n").split("\n");
  const sections = [];
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const nextLine = (lines[i + 1] || "").trim();
    const prevLine = (lines[i - 1] || "").trim();

    const looksLikeHeading = isRecognizedSectionHeading(line, prevLine, nextLine, i === 0);

    if (looksLikeHeading) {
      if (current) {
        current.body = current.bodyLines.join("\n").trim();
        sections.push(current);
      }
      current = {
        id: sections.length,
        label: trimmed,
        bodyLines: [],
        body: "",
      };
    } else if (current) {
      current.bodyLines.push(line);
    } else if (trimmed.length > 0) {
      current = {
        id: sections.length,
        label: `Teil ${sections.length + 1}`,
        bodyLines: [line],
        body: "",
      };
    }
  }

  if (current) {
    current.body = current.bodyLines.join("\n").trim();
    sections.push(current);
  }

  return sections.filter((s) => syncSectionText(s).length > 0);
}

function buildArrangedLyricsText() {
  if (!currentSections.length || !currentOrderIndices.length) {
    return editingSong ? editingSong.lyrics : "";
  }
  return currentOrderIndices
    .map((idx) => syncSectionText(currentSections[idx]))
    .filter((t) => t.length > 0)
    .join("\n\n");
}

function renderSectionEditorPanel() {
  if (!sectionEditorPanelEl || !sectionLabelInputEl || !sectionBodyTextareaEl) return;

  const section = currentSections[selectedSectionIdx];
  if (!editingSong || !section) {
    sectionEditorPanelEl.classList.add("hidden");
    sectionLabelInputEl.value = "";
    sectionBodyTextareaEl.value = "";
    return;
  }

  sectionEditorPanelEl.classList.remove("hidden");
  if (sectionLabelInputEl.value !== section.label) {
    sectionLabelInputEl.value = section.label;
  }
  if (sectionBodyTextareaEl.value !== section.body) {
    sectionBodyTextareaEl.value = section.body;
  }
}

function updateSelectedChipLabelText() {
  const section = currentSections[selectedSectionIdx];
  if (!section || !arrangementChipsEl) return;
  const selectedChip = arrangementChipsEl.querySelector(".arrangement-chip.is-selected .chip-select-btn");
  if (selectedChip) {
    selectedChip.textContent = section.label || `Teil ${selectedSectionIdx + 1}`;
  }
}

function renderArrangementChips() {
  if (!arrangementBarEl || !arrangementChipsEl) return;

  if (!editingSong || currentSections.length === 0) {
    arrangementBarEl.classList.add("hidden");
    arrangementChipsEl.innerHTML = "";
    renderSectionEditorPanel();
    return;
  }

  if (editingSongTitleEl) {
    editingSongTitleEl.textContent = editingSong.title || "";
  }

  if (!currentOrderIndices.includes(selectedSectionIdx)) {
    selectedSectionIdx = currentOrderIndices[0];
  }

  arrangementBarEl.classList.remove("hidden");
  arrangementChipsEl.innerHTML = "";

  currentOrderIndices.forEach((sectionIdx, pos) => {
    const section = currentSections[sectionIdx];
    if (!section) return;

    const chip = document.createElement("div");
    chip.className = "arrangement-chip";
    chip.classList.toggle("is-selected", sectionIdx === selectedSectionIdx);

    const hlColor = getSectionHighlightColor(section.label);
    if (hlColor) {
      chip.classList.add("has-section-hl");
      chip.dataset.color = hlColor;
    }

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "chip-select-btn";
    selectBtn.textContent = section.label || `Teil ${sectionIdx + 1}`;
    selectBtn.title = "Abschnitt zum Umbenennen und Bearbeiten auswählen";
    selectBtn.addEventListener("click", () => {
      selectedSectionIdx = sectionIdx;
      renderArrangementChips();
      renderSectionEditorPanel();
    });

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "chip-move-btn";
    upBtn.textContent = "↑";
    upBtn.disabled = pos === 0;
    upBtn.addEventListener("click", () => {
      if (pos === 0) return;
      const next = currentOrderIndices.slice();
      [next[pos - 1], next[pos]] = [next[pos], next[pos - 1]];
      currentOrderIndices = next;
      renderArrangementChips();
    });

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "chip-move-btn";
    downBtn.textContent = "↓";
    downBtn.disabled = pos === currentOrderIndices.length - 1;
    downBtn.addEventListener("click", () => {
      if (pos >= currentOrderIndices.length - 1) return;
      const next = currentOrderIndices.slice();
      [next[pos], next[pos + 1]] = [next[pos + 1], next[pos]];
      currentOrderIndices = next;
      renderArrangementChips();
    });

    const dupBtn = document.createElement("button");
    dupBtn.type = "button";
    dupBtn.className = "chip-dup-btn";
    dupBtn.textContent = "+";
    dupBtn.title = "Abschnitt wiederholen";
    dupBtn.addEventListener("click", () => {
      const next = currentOrderIndices.slice();
      next.splice(pos + 1, 0, sectionIdx);
      currentOrderIndices = next;
      renderArrangementChips();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "chip-remove-btn";
    delBtn.textContent = "×";
    delBtn.disabled = currentOrderIndices.length <= 1;
    delBtn.addEventListener("click", () => {
      if (currentOrderIndices.length <= 1) return;
      currentOrderIndices = currentOrderIndices.filter((_, i) => i !== pos);
      if (!currentOrderIndices.includes(selectedSectionIdx)) {
        selectedSectionIdx = currentOrderIndices[0];
      }
      renderArrangementChips();
      renderSectionEditorPanel();
    });

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "chip-actions";
    actionsWrap.appendChild(upBtn);
    actionsWrap.appendChild(downBtn);
    actionsWrap.appendChild(dupBtn);
    actionsWrap.appendChild(delBtn);

    chip.appendChild(selectBtn);
    chip.appendChild(actionsWrap);
    arrangementChipsEl.appendChild(chip);
  });

  renderSectionEditorPanel();
}

function handleAddNewSection() {
  if (!editingSong) return;

  const newIdx = currentSections.length;
  const nextNumber = newIdx + 1;
  currentSections.push({
    id: newIdx,
    label: `Teil ${nextNumber}`,
    body: "",
  });
  currentOrderIndices.push(newIdx);
  selectedSectionIdx = newIdx;

  renderArrangementChips();
  renderSectionEditorPanel();
  sectionLabelInputEl?.focus();
  setPenStatus(`Neuer Abschnitt „Teil ${nextNumber}“ hinzugefügt.`);
}

function loadSongIntoPen(title) {
  updatePenPickerLabel(title);
  isCreatingNewSong = false;
  closeNewSongModal();

  const song = allSongs.find((s) => s.title === title) || null;
  editingSong = song;
  setPenStatus("");
  syncPenSongSelectCardVisibility();

  if (!song) {
    currentSections = [];
    currentOrderIndices = [];
    selectedSectionIdx = 0;
    renderArrangementChips();
    return;
  }

  currentSections = parseSongSections(song.lyrics);
  currentOrderIndices = currentSections.map((_, idx) => idx);
  selectedSectionIdx = currentOrderIndices[0] ?? 0;
  renderArrangementChips();
}

function createNewSongDraft() {
  const title = (newSongTitleInputEl?.value || "").trim();
  if (!title) {
    newSongModalErrorEl?.classList.remove("hidden");
    newSongTitleInputEl?.focus();
    return;
  }

  newSongModalErrorEl?.classList.add("hidden");
  closeNewSongModal();

  editingSong = { title, lyrics: "", isNew: true };
  currentSections = [
    { id: 0, label: "Vers 1", body: "" },
    { id: 1, label: "Chorus", body: "" },
  ];
  currentOrderIndices = [0, 1];
  selectedSectionIdx = 0;
  setPenStatus(`Neues Lied „${title}“ vorbereitet. Abschnitte anpassen und speichern.`);
  syncPenSongSelectCardVisibility();
  renderArrangementChips();
}

function handlePenLogin(event) {
  event.preventDefault();
  setPenLoginError("");

  const url = (penWebappUrlInputEl?.value || "").trim();
  if (!url) {
    setPenLoginError("Bitte die Google Apps Script Web-App-URL eingeben.");
    penWebappUrlInputEl?.focus();
    return;
  }

  activeWebappUrl = url;
  isPenAuthenticated = true;
  saveWebappUrl(url);
  savePenAuthState(true);
  syncPenViewState();
}

function resetPenEditorView(statusMessage = "") {
  isCreatingNewSong = false;
  editingSong = null;
  currentSections = [];
  currentOrderIndices = [];
  selectedSectionIdx = 0;

  updatePenPickerLabel("");
  closeNewSongModal();
  arrangementBarEl?.classList.add("hidden");
  sectionEditorPanelEl?.classList.add("hidden");
  if (arrangementChipsEl) {
    arrangementChipsEl.innerHTML = "";
  }
  setPenStatus(statusMessage);
  syncPenSongSelectCardVisibility();
}

async function handleDeleteCurrentSong() {
  if (!editingSong) {
    setPenStatus("Bitte zuerst ein Lied auswählen.", true);
    return;
  }

  const confirmed = window.confirm(
    `Bist du sicher, dass du „${editingSong.title}“ löschen möchtest?`
  );
  if (!confirmed) return;

  const targetTitle = editingSong.title;
  const wasNew = Boolean(editingSong.isNew);

  if (!wasNew && isPenAuthenticated && activeWebappUrl) {
    try {
      await fetch(activeWebappUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "delete",
          title: targetTitle,
        }),
      });
    } catch (err) {
      console.warn("Lösch-Request an Web-App fehlgeschlagen:", err);
    }
  }

  allSongs = allSongs.filter((s) => s.title !== targetTitle);
  if (isSongInSetlist(targetTitle)) {
    await syncSetlistChange(
      setlistTitles.filter((t) => t.trim().toLowerCase() !== targetTitle.toLowerCase())
    );
  }

  if (activeSong && activeSong.title === targetTitle) {
    resetSongSelection();
    songTitleEl.textContent = "Wähle ein Lied aus";
    songLyricsEl.textContent = "Klicke links auf einen Song, um den Liedtext zu öffnen.";
    lyricsViewEl.classList.remove("open", "song-opening", "song-closing");
  }

  renderSongButtons(songSearchEl ? songSearchEl.value : "");
  renderSetlistView();
  populatePenSongSelect();
  resetPenEditorView(`„${targetTitle}“ wurde gelöscht.`);
}

async function handleSaveOrderToSheet() {
  if (!isPenAuthenticated || !activeWebappUrl) {
    isPenAuthenticated = false;
    savePenAuthState(false);
    syncPenViewState();
    setPenLoginError("Bitte zuerst die Web-App-URL eingeben.");
    return;
  }

  if (!editingSong) {
    setPenStatus("Bitte zuerst ein Lied auswählen.", true);
    return;
  }

  const arrangedLyrics = buildArrangedLyricsText();
  if (saveSheetOrderBtn) saveSheetOrderBtn.disabled = true;
  if (cancelSheetEditBtn) cancelSheetEditBtn.disabled = true;
  if (deleteSongBtn) deleteSongBtn.disabled = true;
  setPenStatus("Speichere Änderungen im Sheet...");

  try {
    await fetch(activeWebappUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "save",
        title: editingSong.title,
        lyrics: arrangedLyrics,
      }),
    });

    editingSong.lyrics = arrangedLyrics;
    editingSong.isNew = false;

    if (!allSongs.some((s) => s.title.toLowerCase() === editingSong.title.toLowerCase())) {
      allSongs.push({ title: editingSong.title, lyrics: arrangedLyrics });
      allSongs.sort((a, b) => a.title.localeCompare(b.title, "de", { sensitivity: "base" }));
      renderSongButtons(songSearchEl ? songSearchEl.value : "");
      renderSetlistView();
      populatePenSongSelect();
      updatePenPickerLabel(editingSong.title);
    }

    if (activeSong && activeSong.title === editingSong.title) {
      activeSong.lyrics = arrangedLyrics;
      renderHighlightedLyrics(arrangedLyrics);
    }

   isCreatingNewSong = false;
    closeNewSongModal();
    renderArrangementChips();
    setPenStatus("Gespeichert! Alle Nutzer sehen nun die neue Version.");
  } catch (err) {
    setPenStatus(err.message || "Fehler beim Speichern im Sheet.", true);
  } finally {
    if (saveSheetOrderBtn) saveSheetOrderBtn.disabled = false;
    if (cancelSheetEditBtn) cancelSheetEditBtn.disabled = false;
    if (deleteSongBtn) deleteSongBtn.disabled = false;
  }
}

/* ==========================================================================
   EVENT-LISTENER & START
   ========================================================================== */
toggleAllSectionHlBtn?.addEventListener("click", () => {
  sectionColorState.enabled = !sectionColorState.enabled;
  saveSectionColorState();
  renderSectionColorsSettings();
  refreshLiveHighlights();
});

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target;
    if (target !== "view-home") {
      resetSongSelection();
      lyricsViewEl.classList.remove("open", "song-opening", "song-closing");
    }
    if (target !== "view-setlist") {
      resetSetlistSelection();
      setlistLyricsViewEl?.classList.remove("open", "song-opening", "song-closing");
    }
    navigateTo(target);
  });
});

if (saveSheetIdBtn) {
  saveSheetIdBtn.addEventListener("click", handleSaveSheetId);
}

if (sheetIdInputEl) {
  sheetIdInputEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSaveSheetId();
    }
  });
}

if (songSearchEl) {
  songSearchEl.addEventListener("input", (event) => {
    renderSongButtons(event.target.value);
  });
}

if (backBtn) {
  backBtn.addEventListener("click", closeMobileSong);
}

if (setlistBackBtn) {
  setlistBackBtn.addEventListener("click", closeMobileSetlistSong);
}

shareSongBtn?.addEventListener("click", () => {
  shareSongText(activeSong);
});

setlistShareSongBtn?.addEventListener("click", () => {
  shareSongText(activeSetlistSong);
});

if (reloadBtn) {
  reloadBtn.addEventListener("click", () => loadSongs(false));
}

copyAppsScriptBtn?.addEventListener("click", async () => {
  try {
    const ok = await copyTextToClipboard(APPS_SCRIPT_CODE);
    showCopyFeedback(ok ? "Kopiert!" : "Kopieren fehlgeschlagen", !ok);
  } catch (_) {
    showCopyFeedback("Kopieren fehlgeschlagen", true);
  }
});

penLoginFormEl?.addEventListener("submit", handlePenLogin);

newSongBtn?.addEventListener("click", openNewSongMode);

createSongDraftBtn?.addEventListener("click", createNewSongDraft);

penLogoutBtn?.addEventListener("click", () => {
  isPenAuthenticated = false;
  savePenAuthState(false);
  resetPenEditorView("");
  syncPenViewState();
});

penSongPickerBtn?.addEventListener("click", openPenSongModal);
penSongModalBackdropEl?.addEventListener("click", closePenSongModal);
penSongModalCloseBtn?.addEventListener("click", closePenSongModal);

penSongModalSearchEl?.addEventListener("input", (event) => {
  renderPenSongModalList(event.target.value);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (sectionColorModalEl && !sectionColorModalEl.classList.contains("hidden")) {
      closeSectionColorModal();
    } else if (penSongModalEl && !penSongModalEl.classList.contains("hidden")) {
      closePenSongModal();
    }
  }
});

sectionLabelInputEl?.addEventListener("input", (event) => {
  const section = currentSections[selectedSectionIdx];
  if (!section) return;
  section.label = event.target.value;
  updateSelectedChipLabelText();
  const selectedChip = arrangementChipsEl?.querySelector(".arrangement-chip.is-selected");
  if (selectedChip) {
    const hlColor = getSectionHighlightColor(section.label);
    selectedChip.classList.toggle("has-section-hl", Boolean(hlColor));
    if (hlColor) {
      selectedChip.dataset.color = hlColor;
    } else {
      delete selectedChip.dataset.color;
    }
  }
});

sectionBodyTextareaEl?.addEventListener("input", (event) => {
  const section = currentSections[selectedSectionIdx];
  if (!section) return;
  section.body = event.target.value;
});

addSectionBtn?.addEventListener("click", handleAddNewSection);

resetArrangementBtn?.addEventListener("click", () => {
  if (!editingSong) return;
  if (editingSong.isNew) {
    createNewSongDraft();
    return;
  }
  currentSections = parseSongSections(editingSong.lyrics);
  currentOrderIndices = currentSections.map((_, idx) => idx);
  selectedSectionIdx = currentOrderIndices[0] ?? 0;
  renderArrangementChips();
  setPenStatus("Auf aktuelle Sheet-Reihenfolge zurückgesetzt.");
});

deleteSongBtn?.addEventListener("click", handleDeleteCurrentSong);

cancelSheetEditBtn?.addEventListener("click", () => {
  resetPenEditorView("");
});

saveSheetOrderBtn?.addEventListener("click", handleSaveOrderToSheet);

function startAutoSync() {
  if (autoSyncTimerId) {
    window.clearInterval(autoSyncTimerId);
  }
  autoSyncTimerId = window.setInterval(() => {
    const isEditingInPen =
      pageViews["view-pen"]?.classList.contains("active") &&
      isPenAuthenticated &&
      (isCreatingNewSong || Boolean(editingSong));

    if (!document.hidden && navigator.onLine && getSavedSheetId() && !isEditingInPen) {
      loadSongs(true);
    }
  }, AUTO_SYNC_INTERVAL_MS);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && navigator.onLine && getSavedSheetId()) {
    loadSongs(true);
  }
});

window.addEventListener("focus", () => {
  if (navigator.onLine && getSavedSheetId()) {
    loadSongs(true);
  }
});

window.addEventListener("online", () => {
  if (getSavedSheetId()) {
    loadSongs(true);
  }
});

renderSectionColorsSettings();
syncPenViewState();
startAutoSync();

if (!getSavedSheetId()) {
  navigateTo("view-settings");
} else {
  navigateTo("view-home");
  loadSongs();
}