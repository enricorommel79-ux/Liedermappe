/* ==========================================================================
   1. DOM-REFERENZEN
   ========================================================================== */
const pageTitleEl = document.getElementById("page-title");
const navButtons = Array.from(document.querySelectorAll(".nav-btn[data-target]"));
const pageViews = {
  "view-pen": document.getElementById("view-pen"),
  "view-home": document.getElementById("view-home"),
  "view-setlist": document.getElementById("view-setlist"),
  "view-settings": document.getElementById("view-settings"),
};

// Liedersuche, Liederliste & Liedtext
const tagFilterBtn = document.getElementById("tag-filter-btn");
const tagFilterModalEl = document.getElementById("tag-filter-modal");
const tagFilterModalBackdropEl = document.getElementById("tag-filter-modal-backdrop");
const tagFilterModalCloseBtn = document.getElementById("tag-filter-modal-close");
const tagFilterListEl = document.getElementById("tag-filter-list");
const tagFilterClearBtn = document.getElementById("tag-filter-clear-btn");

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

// Einstellungen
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

// Bearbeiten: Login & Auswahl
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

// Bearbeiten: Neues Lied & Import-Popups
const newSongModalEl = document.getElementById("new-song-modal");
const newSongModalBackdropEl = document.getElementById("new-song-modal-backdrop");
const newSongModalCloseBtn = document.getElementById("new-song-modal-close");
const newSongModalErrorEl = document.getElementById("new-song-modal-error");
const newSongTitleInputEl = document.getElementById("new-song-title-input");
const createSongDraftBtn = document.getElementById("create-song-draft-btn");
const editorSaveStatusEl = document.getElementById("editor-save-status");

const importSongBtn = document.getElementById("import-song-btn");
const importSourceModalEl = document.getElementById("import-source-modal");
const importSourceModalBackdropEl = document.getElementById("import-source-modal-backdrop");
const importSourceModalCloseBtn = document.getElementById("import-source-modal-close");
const importPropresenterBtn = document.getElementById("import-propresenter-btn");
const propresenterFileInputEl = document.getElementById("propresenter-file-input");

const importTextBtn = document.getElementById("import-text-btn");
const textImportModalEl = document.getElementById("text-import-modal");
const textImportModalBackdropEl = document.getElementById("text-import-modal-backdrop");
const textImportModalCloseBtn = document.getElementById("text-import-modal-close");
const importSongTitleInputEl = document.getElementById("import-song-title-input");
const importRawTextTextareaEl = document.getElementById("import-raw-text-textarea");
const textImportModalErrorEl = document.getElementById("text-import-modal-error");
const analyzeImportTextBtn = document.getElementById("analyze-import-text-btn");
const importOpenLpBtn = document.getElementById("import-openlp-btn");
const openlpFileInputEl = document.getElementById("openlp-file-input");

// Bearbeiten: Abschnitts-Editor & Aktionen
const PEN_SESSION_MAP_KEY = "liedermappe_pen_session_map_v1";
const SHEET_SCRIPT_URL_MAP_KEY = "liedermappe_sheet_script_url_map_v1";
const penUsernameInputEl = document.getElementById("pen-username-input");
const penPasswordInputEl = document.getElementById("pen-password-input");

const editingSongTitleEl = document.getElementById("editing-song-title");
const arrangementBarEl = document.getElementById("arrangement-bar");
const arrangementChipsEl = document.getElementById("arrangement-chips");
const resetArrangementBtn = document.getElementById("reset-arrangement-btn");
const addSectionBtn = document.getElementById("add-section-btn");
const sectionEditorPanelEl = document.getElementById("section-editor-panel");
const sectionLabelInputEl = document.getElementById("section-label-input");
const sectionBodyTextareaEl = document.getElementById("section-body-textarea");
const sectionBodyGroupEl = document.getElementById("section-body-group");
const deleteSongBtn = document.getElementById("delete-song-btn");
const cancelSheetEditBtn = document.getElementById("cancel-sheet-edit-btn");
const saveSheetOrderBtn = document.getElementById("save-sheet-order-btn");
const sectionChordPanelEl = document.getElementById("section-chord-panel");
const sectionChordTextareaEl = document.getElementById("section-chord-textarea");

const editingSongTagsChipsEl = document.getElementById("editing-song-tags-chips");
const editSongTagsBtn = document.getElementById("edit-song-tags-btn");
const songTagsModalEl = document.getElementById("song-tags-modal");
const songTagsModalBackdropEl = document.getElementById("song-tags-modal-backdrop");
const songTagsModalCloseBtn = document.getElementById("song-tags-modal-close");
const newSongTagInputEl = document.getElementById("new-song-tag-input");
const addSongTagBtn = document.getElementById("add-song-tag-btn");
const songTagsModalListEl = document.getElementById("song-tags-modal-list");
const applySongTagsBtn = document.getElementById("apply-song-tags-btn");

/* ==========================================================================
   2. LAUFZEIT-ZUSTAND & STAR-ANIMATION-CACHE
   ========================================================================== */
let allSongs = [];
let activeSong = null;
let activeSetlistSong = null;
let isClosingSong = false;
let isClosingSetlistSong = false;
let sectionColorState = loadSectionColorState();
let selectedTags = new Set();
let editingSongTags = [];
let draftSongTags = new Set();

let activeWebappUrl = "";
let penSession = null; // { username, password }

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
let activeChordSectionIdx = null;
let downloadCooldownUntil = 0;

const pendingStarAnim = new Map();

function applyStarAnimation(el, animClass) {
  if (!el) return;

  if (el._starAnimTimeoutId) {
    window.clearTimeout(el._starAnimTimeoutId);
    el._starAnimTimeoutId = null;
  }

  el.classList.remove("is-popping", "is-unpopping");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "";
  el.classList.add(animClass);

  el._starAnimTimeoutId = window.setTimeout(() => {
    el.classList.remove("is-popping", "is-unpopping");
    el.style.animation = "";
    el._starAnimTimeoutId = null;
  }, 420);
}

/* ==========================================================================
   3. BOTTOM-NAV & SESSION-/SCRIPT-URL-HELFER
   ========================================================================== */
function syncBottomNavGlide() {
  const nav = document.querySelector(".bottom-nav");
  if (!nav) return;

  const activeBtn = nav.querySelector(".nav-btn.is-active");
  if (!activeBtn) {
    nav.style.setProperty("--nav-pill-ready", "0");
    return;
  }

  const navRect = nav.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const offsetX = btnRect.left - navRect.left + (btnRect.width - activeBtn.offsetWidth) / 2;

  nav.style.setProperty("--nav-pill-x", `${Math.round(offsetX)}px`);
  nav.style.setProperty("--nav-pill-ready", "1");
}

function scheduleBottomNavGlide() {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(syncBottomNavGlide);
  });
}

window.addEventListener("resize", syncBottomNavGlide, { passive: true });
window.addEventListener("load", scheduleBottomNavGlide, { once: true });
document.addEventListener("DOMContentLoaded", scheduleBottomNavGlide);

function getPenSessionForSheet(sheetId) {
  const id = String(sheetId || "").trim();
  if (!id) return null;
  try {
    const map = JSON.parse(localStorage.getItem(PEN_SESSION_MAP_KEY) || "{}");
    const entry = map[id];
    if (entry && entry.username && entry.password) {
      return { username: String(entry.username), password: String(entry.password) };
    }
  } catch (_) {}
  return null;
}

function savePenSessionForSheet(sheetId, session) {
  const id = String(sheetId || "").trim();
  if (!id) return;
  try {
    const map = JSON.parse(localStorage.getItem(PEN_SESSION_MAP_KEY) || "{}");
    if (session && session.username && session.password) {
      map[id] = { username: session.username, password: session.password };
    } else {
      delete map[id];
    }
    localStorage.setItem(PEN_SESSION_MAP_KEY, JSON.stringify(map));
  } catch (_) {}
}

function clearCachedScriptUrlForSheet(sheetId) {
  const cleanId = String(sheetId || "").trim();
  if (!cleanId) return;
  try {
    const map = JSON.parse(localStorage.getItem(SHEET_SCRIPT_URL_MAP_KEY) || "{}");
    delete map[cleanId];
    localStorage.setItem(SHEET_SCRIPT_URL_MAP_KEY, JSON.stringify(map));
  } catch (_) {}
}

async function resolveScriptUrlForSheet(sheetId, forceRefresh = false) {
  const cleanId = String(sheetId || "").trim();
  if (!cleanId) return "";

  if (forceRefresh) {
    clearCachedScriptUrlForSheet(cleanId);
  }

  const url =
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}` +
    `/gviz/tq?tqx=out:json&sheet=${encodeURIComponent("Einstellungen")}&t=${Date.now()}`;

  try {
    const res = await fetch(url);
    const raw = await res.text();
    const urlMatch = raw.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/);

    if (urlMatch) {
      const scriptUrl = urlMatch[0];
      const map = JSON.parse(localStorage.getItem(SHEET_SCRIPT_URL_MAP_KEY) || "{}");
      map[cleanId] = scriptUrl;
      localStorage.setItem(SHEET_SCRIPT_URL_MAP_KEY, JSON.stringify(map));
      return scriptUrl;
    }
  } catch (err) {
    console.warn("Konnte Skript-Link nicht aus 'Einstellungen' laden:", err);
  }

  if (forceRefresh) return "";

  try {
    const map = JSON.parse(localStorage.getItem(SHEET_SCRIPT_URL_MAP_KEY) || "{}");
    return String(map[cleanId] || "").trim();
  } catch (_) {
    return "";
  }
}

/* ==========================================================================
   4. SETLISTE & SYNC
   ========================================================================== */
function createChordBadgeElement() {
  const chordBadge = document.createElement("span");
  chordBadge.className = "song-chord-icon";
  chordBadge.title = "Akkorde vorhanden";
  chordBadge.setAttribute("aria-label", "Akkorde vorhanden");
  chordBadge.innerHTML = getSvgIcon("note");
  return chordBadge;
}

function songHasAnyChords(song) {
  if (!song) return false;
  return Boolean(String(song.chordLyrics || "").trim() || songHasChords(song.lyrics));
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
  return Boolean(key) && setlistTitles.some((t) => t.trim().toLowerCase() === key);
}

function parseSetlistRowValue(rawValue) {
  return normalizeSetlistTitles(String(rawValue || "").split(","));
}

function loadSavedSetlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETLIST);
    return normalizeSetlistTitles(raw ? JSON.parse(raw) : []);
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

  if (!isPenAuthenticated || !activeWebappUrl || !penSession?.username || !penSession?.password) {
    return true;
  }

  try {
    await fetch(activeWebappUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "setlist",
        username: penSession.username,
        password: penSession.password,
        titles: cleaned,
      }),
    });
    return true;
  } catch (err) {
    if (currentVersion === setlistSyncVersion) {
      console.warn("Setliste konnte nicht im Sheet gespeichert werden:", err);
      setSetlistStatus("Hinweis: Sheet-Sync fehlgeschlagen, lokal gespeichert.", true);
    }
    return false;
  }
}

function toggleSongInSetlist(title) {
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) return;

  const exists = isSongInSetlist(cleanTitle);
  const nextTitles = exists
    ? setlistTitles.filter((t) => t.trim().toLowerCase() !== cleanTitle.toLowerCase())
    : [...setlistTitles, cleanTitle];

  syncSetlistChange(nextTitles);
}

function removeSongFromSetlist(title) {
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) return;

  const nextTitles = setlistTitles.filter(
    (t) => t.trim().toLowerCase() !== cleanTitle.toLowerCase()
  );
  syncSetlistChange(nextTitles, "");
}

/* ==========================================================================
   5. ABSCHNITTS-FARBEN & HERVORHEBUNG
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
      } else if (parsed.types?.[def.id]?.color) {
        state.colors[def.id] = parsed.types[def.id].color;
      }
    });
    return state;
  } catch (_) {
    return defaults;
  }
}

function saveSectionColorState() {
  try {
    localStorage.setItem(STORAGE_KEY_SECTION_COLORS, JSON.stringify(sectionColorState));
  } catch (_) {}
}

function getSectionTypeId(labelText) {
  const trimmed = String(labelText || "").trim();
  const match = SECTION_TYPE_DEFS.find((def) => def.pattern.test(trimmed));
  return match ? match.id : null;
}

function getSectionHighlightColor(labelText) {
  if (!sectionColorState.enabled) return null;
  const typeId = getSectionTypeId(labelText);
  return typeId ? sectionColorState.colors[typeId] || null : null;
}

function isRecognizedSectionHeading(line, prevLine = "", nextLine = "", isFirstLine = false) {
  const trimmed = String(line || "")
    .trim()
    .replace(/[:\-–—]+$/, "")
    .trim();

  if (!trimmed || trimmed.length > 40 || trimmed.endsWith(",") || trimmed.endsWith(".")) {
    return false;
  }

  const keysPattern = getKnownSectionKeywords().map(escapeRegExp).join("|");
  if (!keysPattern) return false;

  const headingRegex = new RegExp(`^(?:${keysPattern})(?:\\s+.*)?$`, "i");
  return (
    headingRegex.test(trimmed) &&
    (isFirstLine || prevLine.trim() === "" || nextLine.trim().length > 0)
  );
}

function renderHighlightedLyricsInto(targetEl, lyricsText) {
  const rawText = String(lyricsText || "");
  const preparedText = showChordsEnabled ? rawText : filterChordOnlyLinesForPlainView(rawText);
  const effectiveText = showChordsEnabled ? rawText : stripChordsFromText(preparedText);

  if (targetEl) {
    targetEl.classList.toggle("has-chords", showChordsEnabled && songHasChords(rawText));
  }

  if (!sectionColorState.enabled && !showChordsEnabled) {
    targetEl.textContent = cleanPlainLyricsText(effectiveText);
    return;
  }

  const rawLines = effectiveText.replace(/\r\n/g, "\n").split("\n");
  const lines = showChordsEnabled
    ? rawLines
    : rawLines.filter((line, idx) => {
        const prevLine = idx > 0 ? rawLines[idx - 1] : "";
        const nextLine = idx < rawLines.length - 1 ? rawLines[idx + 1] : "";
        if (!isRecognizedSectionHeading(line, prevLine, nextLine, idx === 0)) {
          return true;
        }

        let nextContentLine = "";
        for (let j = idx + 1; j < rawLines.length; j++) {
          const candidate = rawLines[j].trim();
          if (candidate) {
            nextContentLine = candidate;
            break;
          }
        }

        if (!nextContentLine) return false;
        const nextPrev = idx > 0 ? rawLines[idx - 1] : "";
        const nextAfter = idx + 2 < rawLines.length ? rawLines[idx + 2] : "";
        return !isRecognizedSectionHeading(nextContentLine, nextPrev, nextAfter, false);
      });

  const htmlLines = lines.map((line, i) => {
    const prevLine = i > 0 ? lines[i - 1] : "";
    const nextLine = i < lines.length - 1 ? lines[i + 1] : "";
    const isHeading = isRecognizedSectionHeading(line, prevLine, nextLine, i === 0);

    if (!isHeading) {
      return showChordsEnabled
        ? renderChordLineHtml(line, currentTransposeSteps)
        : escapeHtml(line);
    }

    const trimmed = line.trim();
    const color = sectionColorState.enabled ? getSectionHighlightColor(trimmed) : null;
    if (!color) return escapeHtml(line);

    const leadingSpace = (line.match(/^\s*/) || [""])[0];
    return `${leadingSpace}<mark class="word-hl" data-color="${color}">${escapeHtml(trimmed)}</mark>`;
  });

  targetEl.innerHTML = htmlLines.join("\n");
}

function renderHighlightedLyrics(lyricsText) {
  renderHighlightedLyricsInto(songLyricsEl, lyricsText);
  if (activeSetlistSong) {
    renderHighlightedLyricsInto(setlistSongLyricsEl, getDisplayLyricsForSong(activeSetlistSong));
  }
}

function refreshLiveHighlights() {
  if (activeSong) {
    renderHighlightedLyricsInto(songLyricsEl, getDisplayLyricsForSong(activeSong));
  }
  if (activeSetlistSong) {
    renderHighlightedLyricsInto(setlistSongLyricsEl, getDisplayLyricsForSong(activeSetlistSong));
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
  closeAnimatedModal(sectionColorModalEl, () => {
    activeColorPickerTypeId = null;
  });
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
    colorBtn.setAttribute("aria-label", `Farbe für ${def.label} wählen`);
    colorBtn.title = `Farbe für ${def.label} wählen`;
    colorBtn.addEventListener("click", () => openSectionColorModal(def));

    row.appendChild(nameEl);
    row.appendChild(colorBtn);
    sectionColorsListEl.appendChild(row);
  });

  if (toggleAllSectionHlBtn) {
    toggleAllSectionHlBtn.textContent = sectionColorState.enabled ? "Deaktivieren" : "Aktivieren";
    toggleAllSectionHlBtn.classList.toggle("is-disabled-state", !sectionColorState.enabled);
  }
}

/* ==========================================================================
   6. NAVIGATION & ANSICHTEN (SONGS / SETLISTE / MOBILE)
   ========================================================================== */
function resetSongSelection() {
  activeSong = null;
  isClosingSong = false;
  songListEl?.querySelectorAll(".song-btn").forEach((btn) => btn.classList.remove("active"));
  shareSongBtn?.classList.remove("hidden");
}

function resetSetlistSelection() {
  activeSetlistSong = null;
  isClosingSetlistSong = false;
  setlistSongListEl?.querySelectorAll(".song-btn").forEach((btn) => btn.classList.remove("active"));
  setlistShareSongBtn?.classList.remove("hidden");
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
  } else if (viewId === "view-setlist") {
    renderSetlistView();
  } else if (viewId === "view-settings") {
    modalErrorEl?.classList.add("hidden");
    if (sheetIdInputEl) sheetIdInputEl.value = getSavedSheetId();
    renderSectionColorsSettings();
  }

  syncPenViewState();
  scheduleBottomNavGlide();
}

function openSong(song) {
  activeSong = song;
  isClosingSong = false;
  currentTransposeSteps = 0;
  updateChordToolbarUi?.();
  songTitleEl.textContent = song.title;
  renderHighlightedLyricsInto(songLyricsEl, getDisplayLyricsForSong(song));
  shareSongBtn?.classList.remove("hidden");

  songListEl.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.title === song.title);
  });

  if (window.matchMedia("(max-width: 1024px)").matches) {
    lyricsViewEl.classList.remove("song-closing");
    lyricsViewEl.classList.add("open", "song-opening");

    const editorContentEl = lyricsViewEl.querySelector(".editor-content");
    if (editorContentEl) editorContentEl.scrollTop = 0;
    lyricsViewEl.scrollTop = 0;

    window.setTimeout(() => {
      lyricsViewEl.classList.remove("song-opening");
    }, 260);

    pushSongHistoryState("home"); // <-- hier
  }
}

function openSetlistSong(song) {
  activeSetlistSong = song;
  isClosingSetlistSong = false;
  currentTransposeSteps = 0;
  updateChordToolbarUi?.();
  setlistSongTitleEl.textContent = song.title;
  renderHighlightedLyricsInto(setlistSongLyricsEl, getDisplayLyricsForSong(song));
  setlistShareSongBtn?.classList.remove("hidden");

  setlistSongListEl?.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.title === song.title);
  });

  if (window.matchMedia("(max-width: 1024px)").matches && setlistLyricsViewEl) {
    setlistLyricsViewEl.classList.remove("song-closing");
    setlistLyricsViewEl.classList.add("open", "song-opening");

    const editorContentEl = setlistLyricsViewEl.querySelector(".editor-content");
    if (editorContentEl) editorContentEl.scrollTop = 0;
    setlistLyricsViewEl.scrollTop = 0;

    window.setTimeout(() => {
      setlistLyricsViewEl.classList.remove("song-opening");
    }, 260);

    pushSongHistoryState("setlist");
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

const SONG_HISTORY_KEY = "liedermappeSongView";
let songHistoryDepth = 0;
let suppressPopstateClose = false;

function isMobileSongViewOpen() {
  return window.matchMedia("(max-width: 1024px)").matches;
}

function getOpenSongViewType() {
  if (!isMobileSongViewOpen()) return null;
  if (setlistLyricsViewEl?.classList.contains("open") && !isClosingSetlistSong) {
    return "setlist";
  }
  if (lyricsViewEl?.classList.contains("open") && !isClosingSong) {
    return "home";
  }
  return null;
}

function pushSongHistoryState(viewType) {
  if (!isMobileSongViewOpen() || !window.history?.pushState) return;
  try {
    const nextDepth = songHistoryDepth + 1;
    window.history.pushState(
      { [SONG_HISTORY_KEY]: viewType, depth: nextDepth },
      "",
      window.location.href
    );
    songHistoryDepth = nextDepth;
  } catch (_) {}
}

function closeActiveSongFromHistory() {
  const openType = getOpenSongViewType();
  if (openType === "setlist") {
    closeMobileSetlistSong();
    return true;
  }
  if (openType === "home") {
    closeMobileSong();
    return true;
  }
  return false;
}

function handleBackButtonClick(viewType) {
  if (songHistoryDepth > 0 && window.history?.back) {
    songHistoryDepth = Math.max(0, songHistoryDepth - 1);
    window.history.back();
    return;
  }
  if (viewType === "setlist") closeMobileSetlistSong();
  else closeMobileSong();
}

window.addEventListener("popstate", () => {
  if (suppressPopstateClose) {
    suppressPopstateClose = false;
    return;
  }
  songHistoryDepth = Math.max(0, songHistoryDepth - 1);
  closeActiveSongFromHistory();
});

document.addEventListener("keydown", (e) => {
  const tag = e.target?.tagName;
  const isTyping =
    tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable;
  if (isTyping) return;

  const openType = getOpenSongViewType();
  if (!openType) return;

  if (e.key === "Escape" || (e.altKey && e.key === "ArrowLeft") || e.key === "Backspace") {
    e.preventDefault();
    handleBackButtonClick(openType);
  }
});

function renderSetlistView() {
  if (!setlistSongListEl) return;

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

  setlistSongListEl.innerHTML = "";

  if (items.length === 0) {
    setlistSongListEl.textContent = "Keine Lieder vorhanden.";
    setlistSongListEl.style.textAlign = "center";
    return;
  }

  setlistSongListEl.style.textAlign = "";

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

    if (songHasAnyChords(song)) {
      btn.appendChild(createChordBadgeElement());
    }

    if (isPenAuthenticated) {
      const removeSpan = document.createElement("span");
      removeSpan.className = "setlist-remove-icon";
      removeSpan.setAttribute("role", "button");
      removeSpan.setAttribute("tabindex", "0");
      removeSpan.setAttribute("aria-label", `${song.title} aus Setliste entfernen`);
      removeSpan.title = "Aus Setliste entfernen";
      removeSpan.innerHTML = getSvgIcon("close");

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

    btn.addEventListener("click", () => openSetlistSong(song));
    setlistSongListEl.appendChild(btn);
  });
}

/* ==========================================================================
   7. SUCHE, TAG-FILTER & LIEDERLISTE
   ========================================================================== */
function normalizeSearchText(text) {
  return stripChordsFromText(text)
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);

  for (let i = 1; i <= a.length; i++) {
    let current = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const nextVal = Math.min(prev[j] + 1, current + 1, prev[j - 1] + cost);
      prev[j - 1] = current;
      current = nextVal;
    }
    prev[b.length] = current;
  }

  return prev[b.length];
}

function isWordFuzzyMatch(queryWord, candidateWord) {
  if (!queryWord || !candidateWord) return false;
  if (candidateWord.includes(queryWord) || queryWord.includes(candidateWord)) {
    return true;
  }

  const maxLen = Math.max(queryWord.length, candidateWord.length);
  const allowedDistance = maxLen <= 3 ? 0 : maxLen <= 6 ? 1 : 2;
  if (allowedDistance === 0) return false;

  return levenshteinDistance(queryWord, candidateWord) <= allowedDistance;
}

function scoreSongSearchMatch(song, rawQuery) {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) return 1;

  const normTitle = normalizeSearchText(song.title);
  const normLyrics = normalizeSearchText(song.lyrics);
  const queryWords = normQuery.split(" ").filter(Boolean);
  const titleWords = normTitle.split(" ").filter(Boolean);
  const lyricsWords = normLyrics.split(" ").filter(Boolean);

  if (normTitle.includes(normQuery)) {
    return normTitle.startsWith(normQuery) ? 1000 : 850;
  }

  if (queryWords.length > 0 && titleWords.length > 0) {
    let titleWordScore = 0;
    const allTitleWordsMatched = queryWords.every((qWord) => {
      if (titleWords.some((tWord) => tWord.includes(qWord) || qWord.includes(tWord))) {
        titleWordScore += 120;
        return true;
      }
      const fuzzyMatch = titleWords.find((tWord) => isWordFuzzyMatch(qWord, tWord));
      if (fuzzyMatch) {
        const dist = levenshteinDistance(qWord, fuzzyMatch);
        titleWordScore += Math.max(40, 100 - dist * 25);
        return true;
      }
      return false;
    });

    if (allTitleWordsMatched) {
      return 600 + titleWordScore;
    }
  }

  if (normLyrics.includes(normQuery)) {
    return 450;
  }

  if (queryWords.length > 0 && lyricsWords.length > 0) {
    let lyricsWordScore = 0;
    const allLyricsWordsMatched = queryWords.every((qWord) => {
      if (lyricsWords.some((lWord) => lWord.includes(qWord) || qWord.includes(lWord))) {
        lyricsWordScore += 45;
        return true;
      }
      const fuzzyMatch = lyricsWords.find((lWord) => isWordFuzzyMatch(qWord, lWord));
      if (fuzzyMatch) {
        const dist = levenshteinDistance(qWord, fuzzyMatch);
        lyricsWordScore += Math.max(15, 35 - dist * 10);
        return true;
      }
      return false;
    });

    if (allLyricsWordsMatched) {
      return 200 + lyricsWordScore;
    }
  }

  const partialHits = queryWords.filter((qWord) => {
    if (qWord.length < 3) return false;
    return (
      titleWords.some((tWord) => isWordFuzzyMatch(qWord, tWord)) ||
      lyricsWords.some((lWord) => isWordFuzzyMatch(qWord, lWord))
    );
  }).length;

  if (partialHits > 0 && queryWords.length > 1) {
    return 50 * partialHits;
  }

  return 0;
}

function parseSongTags(rawColD) {
  return String(rawColD || "")
    .split(/[,;|]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function getAllAvailableTags(songs) {
  const map = new Map();
  (songs || []).forEach((song) => {
    (song.tags || []).forEach((tag) => {
      const key = tag.toLowerCase();
      if (!map.has(key)) map.set(key, tag);
    });
  });
  return Array.from(map.values()).sort((a, b) =>
    a.localeCompare(b, "de", { sensitivity: "base" })
  );
}

function matchesSelectedTags(song) {
  if (selectedTags.size === 0) return true;
  const songTagKeys = new Set((song.tags || []).map((t) => t.toLowerCase()));
  return Array.from(selectedTags).every((reqKey) => songTagKeys.has(reqKey));
}

function renderTagFilterPopover() {
  if (!tagFilterListEl) return;

  const tags = getAllAvailableTags(allSongs);
  tagFilterListEl.innerHTML = "";

  if (tags.length === 0) {
    const empty = document.createElement("span");
    empty.className = "song-picker-empty";
    empty.textContent = "Keine Tags in Spalte D gefunden.";
    tagFilterListEl.appendChild(empty);
  } else {
    tags.forEach((tag) => {
      const key = tag.toLowerCase();
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "tag-chip-btn";
      chip.textContent = tag;
      chip.classList.toggle("is-selected", selectedTags.has(key));
      chip.addEventListener("click", () => {
        if (selectedTags.has(key)) selectedTags.delete(key);
        else selectedTags.add(key);
        renderTagFilterPopover();
        renderSongButtons(songSearchEl ? songSearchEl.value : "");
      });
      tagFilterListEl.appendChild(chip);
    });
  }

  if (tagFilterBtn) {
    tagFilterBtn.classList.toggle("is-active", selectedTags.size > 0);
  }
}

function getFilteredAndRankedSongs(rawQuery = "") {
  const trimmedQuery = String(rawQuery || "").trim();
  const normalized = normalizeSearchText(trimmedQuery);
  const tagFiltered = allSongs.filter(matchesSelectedTags);

  if (!normalized) {
    return tagFiltered;
  }

  return tagFiltered
    .map((song) => ({ song, score: scoreSongSearchMatch(song, trimmedQuery) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.song.title.localeCompare(b.song.title, "de", { sensitivity: "base" });
    })
    .map((entry) => entry.song);
}

function renderSongButtons(filterQuery = "") {
  const normalized = normalizeSearchText(filterQuery);
  const filtered = getFilteredAndRankedSongs(filterQuery);

  songListEl.innerHTML = "";

  if (filtered.length === 0) {
    songListEl.textContent = normalized
      ? "Kein passendes Lied gefunden."
      : "Keine Lieder gefunden.";
    songListEl.style.textAlign = "center";
    return;
  }

  songListEl.style.textAlign = "";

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

    if (songHasAnyChords(song)) {
      btn.appendChild(createChordBadgeElement());
    }

    btn.addEventListener("click", () => openSong(song));

    if (isPenAuthenticated) {
      const isStarred = isSongInSetlist(song.title);
      const starSpan = document.createElement("span");
      starSpan.className = "song-star-icon";
      starSpan.classList.toggle("is-starred", isStarred);
      starSpan.setAttribute("role", "button");
      starSpan.setAttribute("tabindex", "0");
      starSpan.setAttribute(
        "aria-label",
        isStarred ? "Aus Setliste entfernen" : "Zur Setliste hinzufügen"
      );
      starSpan.setAttribute("aria-pressed", String(isStarred));
      starSpan.title = isStarred
        ? "In Setliste (klicken zum Entfernen)"
        : "Zur Setliste hinzufügen";
      starSpan.innerHTML = getSvgIcon("star");

      const titleKey = song.title.trim().toLowerCase();
      const pendingAnim = pendingStarAnim.get(titleKey);
      if (pendingAnim && Date.now() - pendingAnim.ts < 1500) {
        pendingStarAnim.delete(titleKey);
        window.requestAnimationFrame(() => applyStarAnimation(starSpan, pendingAnim.animClass));
      }

      const handleStarAction = (e) => {
        e.preventDefault();
        e.stopPropagation();

        const willAdd = !isSongInSetlist(song.title);
        const animClass = willAdd ? "is-popping" : "is-unpopping";

        pendingStarAnim.set(titleKey, { animClass, ts: Date.now() });
        toggleSongInSetlist(song.title);

        window.requestAnimationFrame(() => {
          const entry = pendingStarAnim.get(titleKey);
          if (!entry) return;
          pendingStarAnim.delete(titleKey);

          const currentStar =
            Array.from(songListEl.querySelectorAll(".song-btn"))
              .find((el) => el.dataset.title === song.title)
              ?.querySelector(".song-star-icon") || starSpan;
          applyStarAnimation(currentStar, entry.animClass);
        });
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

/* ==========================================================================
   8. CSV-CACHE, LADEN & SHEET-SPEICHERN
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

function saveCsvBackupLocal(sheetId, csvText) {
  try {
    localStorage.setItem(
      STORAGE_KEY_CACHED_CSV,
      JSON.stringify({ sheetId: sheetId.trim(), csvText, savedAt: Date.now() })
    );
  } catch (_) {}
}

function loadCsvBackupLocal(sheetId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CACHED_CSV);
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    if (parsed && parsed.sheetId === sheetId.trim() && typeof parsed.csvText === "string") {
      return parsed.csvText;
    }
  } catch (_) {}
  return "";
}

async function readOfflineCsv(sheetId, baseCsvUrl) {
  if ("caches" in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const cachedRes = await cache.match(baseCsvUrl);
      if (cachedRes) {
        const text = await cachedRes.text();
        if (text && text.trim()) return text;
      }
    } catch (_) {}
  }
  return loadCsvBackupLocal(sheetId);
}

function applyLoadedCsvText(csvText, sheetId, baseCsvUrl, writeToCache = false) {
  if (writeToCache) {
    saveCsvBackupLocal(sheetId, csvText);
    if ("caches" in window) {
      caches
        .open(CACHE_NAME)
        .then((cache) =>
          cache.put(
            baseCsvUrl,
            new Response(csvText, { headers: { "Content-Type": "text/csv; charset=utf-8" } })
          )
        )
        .catch(() => {});
    }
  }

  const rows = parseCSV(csvText);
  const rawCellD1 =
    rows.length >= 1 && Array.isArray(rows[0]) && rows[0].length > 3 ? rows[0][3] : "";
  setlistTitles = parseSetlistRowValue(rawCellD1);
  saveSetlistLocal(setlistTitles);

  allSongs = rows
    .slice(1)
    .filter((row) => row[0] && row[0].trim() !== "")
    .map((row) => {
      const plainCol = cleanPlainLyricsText(row[1] || "Kein Liedtext vorhanden.");
      const chordCol = String(row[2] || "").trim();
      const tagsCol = parseSongTags(row[3] || "");
      const arrangementsCol = parseSongArrangements(row[4] || "");
      return {
        title: row[0].trim(),
        lyrics: plainCol || "Kein Liedtext vorhanden.",
        chordLyrics: chordCol,
        tags: tagsCol,
        arrangements: arrangementsCol,
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title, "de", { sensitivity: "base" }));

  if (activeSong) {
    const updatedActive = allSongs.find((s) => s.title === activeSong.title);
    if (updatedActive) {
      activeSong = updatedActive;
      updateChordToolbarUi?.();
      songTitleEl.textContent = updatedActive.title;
      renderHighlightedLyricsInto(songLyricsEl, getDisplayLyricsForSong(updatedActive));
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
      updateChordToolbarUi?.();
      setlistSongTitleEl.textContent = updatedSetlistSong.title;
      renderHighlightedLyricsInto(setlistSongLyricsEl, getDisplayLyricsForSong(updatedSetlistSong));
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
}

async function loadSongs(silent = false, force = false) {
  const sheetId = getSavedSheetId();
  if (!sheetId) {
    songListEl.textContent = "Bitte unten rechts über das Zahnrad die Sheet-ID eingeben.";
    navigateTo("view-settings");
    return;
  }

  if (force || !activeWebappUrl) {
    preparePenForCurrentSheet?.();
  }

  const baseCsvUrl = buildSheetCsvUrl(sheetId, SHEET_GID);
  const now = Date.now();
  const inCooldown = !force && now < downloadCooldownUntil;

  if (!navigator.onLine || inCooldown) {
    const offlineCsv = await readOfflineCsv(sheetId, baseCsvUrl);
    if (offlineCsv) {
      applyLoadedCsvText(offlineCsv, sheetId, baseCsvUrl, false);
      return;
    }
    if (!silent && allSongs.length === 0) {
      songListEl.textContent = inCooldown
        ? "Download pausiert (Cooldown aktiv) und keine Offline-Daten vorhanden."
        : "Offline – keine gespeicherten Lieder vorhanden.";
      songListEl.style.textAlign = "center";
    }
    return;
  }

  if (!silent && allSongs.length === 0) {
    songListEl.textContent = "Lade Lieder...";
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, DOWNLOAD_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseCsvUrl}&t=${Date.now()}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP-Fehler ${response.status}`);
    }

    const csvText = await response.text();
    if (csvText.trim().startsWith("<!DOCTYPE html") || csvText.includes("<html")) {
      throw new Error("Sheet ist nicht öffentlich lesbar oder ID ist falsch.");
    }

    downloadCooldownUntil = 0;
    applyLoadedCsvText(csvText, sheetId, baseCsvUrl, true);
  } catch (error) {
    window.clearTimeout(timeoutId);
    downloadCooldownUntil = Date.now() + DOWNLOAD_COOLDOWN_MS;

    const offlineCsv = await readOfflineCsv(sheetId, baseCsvUrl);
    if (offlineCsv) {
      applyLoadedCsvText(offlineCsv, sheetId, baseCsvUrl, false);
      return;
    }

    console.error(error);
    if (!silent) {
      songListEl.textContent =
        error?.name === "AbortError"
          ? "Zeitüberschreitung nach 15 Sek. – keine Offline-Daten vorhanden."
          : "Fehler beim Laden. Prüfe Sheet-ID, Freigabe („Jeder mit dem Link: Betrachter“) und Konsole (F12).";
      songListEl.style.textAlign = "center";
    }
  }
}

async function handleSaveSheetId() {
  const cleanId = extractSheetId(sheetIdInputEl?.value || "");
  if (!cleanId) {
    modalErrorEl?.classList.remove("hidden");
    sheetIdInputEl?.focus();
    return;
  }

  modalErrorEl?.classList.add("hidden");
  await saveSheetIdToCache(cleanId);

  activeWebappUrl = "";
  penSession = null;
  isPenAuthenticated = false;
  resetPenEditorView("");
  syncPenViewState();

  navigateTo("view-home");
  loadSongs();
  preparePenForCurrentSheet?.();
}

function openTagFilterModal() {
  renderTagFilterPopover();
  tagFilterModalEl?.classList.remove("hidden");
}

function closeTagFilterModal() {
  closeAnimatedModal(tagFilterModalEl);
}

function getModalCloseTargetOffset(modalEl, dialogEl) {
  if (!modalEl || !dialogEl) return { x: 150, y: -180 };

  const closeBtn = modalEl.querySelector(
    '[id$="-close"], .modal-close-btn, .song-picker-close-btn, [data-close-modal]'
  );
  const dialogRect = dialogEl.getBoundingClientRect();

  if (!closeBtn) {
    return {
      x: Math.round(dialogRect.width * 0.35),
      y: -Math.round(dialogRect.height * 0.4),
    };
  }

  const btnRect = closeBtn.getBoundingClientRect();
  const dialogCenterX = dialogRect.left + dialogRect.width / 2;
  const dialogCenterY = dialogRect.top + dialogRect.height / 2;
  const btnCenterX = btnRect.left + btnRect.width / 2;
  const btnCenterY = btnRect.top + btnRect.height / 2;

  return {
    x: Math.round(btnCenterX - dialogCenterX),
    y: Math.round(btnCenterY - dialogCenterY),
  };
}

const modalCloseTimers = new WeakMap();

function openAnimatedModal(modalEl) {
  if (!modalEl) return;
  const prevTimer = modalCloseTimers.get(modalEl);
  if (prevTimer) {
    window.clearTimeout(prevTimer);
    modalCloseTimers.delete(modalEl);
  }
  modalEl.classList.remove("is-closing", "hidden");
}

function closeAnimatedModal(modalEl, onAfterClose = null, durationMs = 340) {
  if (!modalEl) return;

  if (modalEl.classList.contains("hidden")) {
    onAfterClose?.();
    return;
  }

  if (modalEl.classList.contains("is-closing")) return;

  const prevTimer = modalCloseTimers.get(modalEl);
  if (prevTimer) window.clearTimeout(prevTimer);

  modalEl.classList.add("is-closing");

  const timerId = window.setTimeout(() => {
    modalEl.classList.remove("is-closing");
    modalEl.classList.add("hidden");
    modalCloseTimers.delete(modalEl);
    onAfterClose?.();
  }, durationMs);

  modalCloseTimers.set(modalEl, timerId);
}

function parseSongArrangements(rawColE) {
  const text = String(rawColE || "").trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}