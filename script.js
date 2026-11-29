const STORAGE_KEY_SHEET_ID = "liedermappe_sheet_id_v1";
const STORAGE_KEY_HIGHLIGHTS = "liedermappe_highlights_v1";
const CACHE_NAME = "liedermappe-sheet-cache-v1";
const SHEET_GID = "";

const pageTitleEl = document.getElementById("page-title");
const navButtons = Array.from(document.querySelectorAll(".nav-btn[data-target]"));
const pageViews = {
  "view-pen": document.getElementById("view-pen"),
  "view-home": document.getElementById("view-home"),
  "view-settings": document.getElementById("view-settings"),
};

const VIEW_TITLES = {
  "view-pen": "Bearbeiten",
  "view-home": "Liedermappe",
  "view-settings": "Einstellungen",
};

const songListEl = document.getElementById("song-list");
const songSearchEl = document.getElementById("song-search");
const lyricsViewEl = document.getElementById("lyrics-view");
const backBtn = document.getElementById("back-btn");
const songTitleEl = document.getElementById("song-title");
const songLyricsEl = document.getElementById("song-lyrics");
const reloadBtn = document.getElementById("reload-btn");

const sheetIdInputEl = document.getElementById("sheet-id-input");
const saveSheetIdBtn = document.getElementById("save-sheet-id-btn");
const modalErrorEl = document.getElementById("modal-error");

const highlightWordsInputEl = document.getElementById("highlight-words-input");
const colorSwatches = Array.from(document.querySelectorAll(".color-swatch[data-color]"));
const addHighlightBtn = document.getElementById("add-highlight-btn");
const highlightErrorEl = document.getElementById("highlight-error");
const highlightRulesListEl = document.getElementById("highlight-rules-list");

const scanQrBtn = document.getElementById("scan-qr-btn");
const qrModalEl = document.getElementById("qr-modal");
const closeQrBtn = document.getElementById("close-qr-btn");
const qrVideoEl = document.getElementById("qr-video");
const qrStatusEl = document.getElementById("qr-status");

let allSongs = [];
let activeSong = null;
let selectedColor = "c1";
let highlightRules = loadHighlightRules();
let isClosingSong = false;
let qrStream = null;
let qrScanFrameId = null;
let qrCanvas = null;
let qrCanvasCtx = null;
let barcodeDetector = null;

function stopQrScanner() {
  if (qrScanFrameId) {
    cancelAnimationFrame(qrScanFrameId);
    qrScanFrameId = null;
  }
  if (qrStream) {
    qrStream.getTracks().forEach((track) => track.stop());
    qrStream = null;
  }
  if (qrVideoEl) {
    qrVideoEl.srcObject = null;
  }
  qrModalEl?.classList.add("hidden");
}

async function handleDecodedQrValue(rawText) {
  const cleanId = extractSheetId(rawText);
  if (!cleanId) {
    if (qrStatusEl) {
      qrStatusEl.textContent = "Kein gültiger QR-Code erkannt – bitte erneut versuchen.";
    }
    return;
  }

  stopQrScanner();
  if (sheetIdInputEl) {
    sheetIdInputEl.value = cleanId;
  }
  await handleSaveSheetId();
}

async function scanQrLoop() {
  if (!qrStream || !qrVideoEl || qrVideoEl.readyState < 2) {
    qrScanFrameId = requestAnimationFrame(scanQrLoop);
    return;
  }

  try {
    if (barcodeDetector) {
      const codes = await barcodeDetector.detect(qrVideoEl);
      if (codes && codes.length > 0 && codes[0].rawValue) {
        await handleDecodedQrValue(codes[0].rawValue);
        return;
      }
    } else if (typeof window.jsQR === "function") {
      if (!qrCanvas) {
        qrCanvas = document.createElement("canvas");
        qrCanvasCtx = qrCanvas.getContext("2d", { willReadFrequently: true });
      }
      qrCanvas.width = qrVideoEl.videoWidth;
      qrCanvas.height = qrVideoEl.videoHeight;
      if (qrCanvas.width > 0 && qrCanvas.height > 0 && qrCanvasCtx) {
        qrCanvasCtx.drawImage(qrVideoEl, 0, 0, qrCanvas.width, qrCanvas.height);
        const imageData = qrCanvasCtx.getImageData(0, 0, qrCanvas.width, qrCanvas.height);
        const qrResult = window.jsQR(imageData.data, imageData.width, imageData.height);
        if (qrResult && qrResult.data) {
          await handleDecodedQrValue(qrResult.data);
          return;
        }
      }
    }
  } catch (err) {
    console.warn("QR-Frame konnte nicht ausgewertet werden:", err);
  }

  qrScanFrameId = requestAnimationFrame(scanQrLoop);
}

async function openQrScanner() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("Kamera wird von diesem Browser oder ohne HTTPS nicht unterstützt.");
    return;
  }

  if ("BarcodeDetector" in window) {
    try {
      barcodeDetector = new window.BarcodeDetector({ formats: ["qr_code"] });
    } catch (_) {
      barcodeDetector = null;
    }
  }

  qrModalEl?.classList.remove("hidden");
  if (qrStatusEl) {
    qrStatusEl.textContent = "Halte den QR-Code mit der Sheet-ID vor die Kamera...";
  }

  try {
    qrStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    qrVideoEl.srcObject = qrStream;
    await qrVideoEl.play();
    qrScanFrameId = requestAnimationFrame(scanQrLoop);
  } catch (err) {
    console.error("Kamera-Zugriff fehlgeschlagen:", err);
    if (qrStatusEl) {
      qrStatusEl.textContent = "Kamera konnte nicht geöffnet werden. Bitte Berechtigung prüfen.";
    }
  }
}

scanQrBtn?.addEventListener("click", openQrScanner);
closeQrBtn?.addEventListener("click", stopQrScanner);
qrModalEl?.addEventListener("click", (event) => {
  if (event.target === qrModalEl) {
    stopQrScanner();
  }
});

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function loadHighlightRules() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HIGHLIGHTS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn("Konnte Hervorhebungsregeln nicht laden:", err);
    return [];
  }
}

function saveHighlightRules() {
  try {
    localStorage.setItem(STORAGE_KEY_HIGHLIGHTS, JSON.stringify(highlightRules));
  } catch (err) {
    console.warn("Konnte Hervorhebungsregeln nicht speichern:", err);
  }
}

function renderHighlightedLyrics(lyricsText) {
  const safeText = escapeHtml(lyricsText);
  const wordToColor = new Map();

  highlightRules.forEach((rule) => {
    rule.words.forEach((w) => {
      const clean = w.trim();
      if (clean) {
        wordToColor.set(clean.toLowerCase(), rule.color);
      }
    });
  });

  if (wordToColor.size === 0) {
    songLyricsEl.textContent = lyricsText;
    return;
  }

  const sortedWords = Array.from(wordToColor.keys()).sort((a, b) => b.length - a.length);
  const pattern = sortedWords.map((w) => escapeRegExp(escapeHtml(w))).join("|");
  const regex = new RegExp(`(?<![\\p{L}\\p{N}_])(${pattern})(?![\\p{L}\\p{N}_])`, "giu");

  songLyricsEl.innerHTML = safeText.replace(regex, (match) => {
    const color = wordToColor.get(match.toLowerCase()) || "c1";
    return `<mark class="word-hl" data-color="${color}">${match}</mark>`;
  });
}

function renderHighlightRulesList() {
  if (!highlightRulesListEl) return;
  highlightRulesListEl.innerHTML = "";

  if (highlightRules.length === 0) {
    return;
  }

  highlightRules.forEach((rule) => {
    const item = document.createElement("div");
    item.className = "highlight-rule-item";

    const info = document.createElement("div");
    info.className = "highlight-rule-info";

    const dot = document.createElement("span");
    dot.className = "highlight-dot";
    dot.dataset.color = rule.color;

    const label = document.createElement("span");
    label.textContent = rule.words.join(", ");

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-rule-btn";
    delBtn.textContent = "Löschen";
    delBtn.addEventListener("click", () => {
      highlightRules = highlightRules.filter((r) => r.id !== rule.id);
      saveHighlightRules();
      renderHighlightRulesList();
      if (activeSong) {
        renderHighlightedLyrics(activeSong.lyrics);
      }
    });

    info.appendChild(dot);
    info.appendChild(label);
    item.appendChild(info);
    item.appendChild(delBtn);
    highlightRulesListEl.appendChild(item);
  });
}

function selectColor(colorKey) {
  selectedColor = colorKey;
  colorSwatches.forEach((btn) => {
    btn.classList.toggle("is-selected", btn.dataset.color === colorKey);
  });
}

function handleAddHighlightRule() {
  const rawInput = (highlightWordsInputEl?.value || "").trim();
  const words = rawInput
    .split(",")
    .map((w) => w.trim())
    .filter((w) => w.length > 0);

  if (words.length === 0) {
    highlightErrorEl?.classList.remove("hidden");
    highlightWordsInputEl?.focus();
    return;
  }

  highlightErrorEl?.classList.add("hidden");
  highlightRules.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    words,
    color: selectedColor,
  });

  saveHighlightRules();
  renderHighlightRulesList();

  if (highlightWordsInputEl) {
    highlightWordsInputEl.value = "";
  }

  if (activeSong) {
    renderHighlightedLyrics(activeSong.lyrics);
  }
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

  if (viewId === "view-settings") {
    modalErrorEl?.classList.add("hidden");
    highlightErrorEl?.classList.add("hidden");
    if (sheetIdInputEl) {
      sheetIdInputEl.value = getSavedSheetId();
    }
    renderHighlightRulesList();
  }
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
  renderHighlightedLyrics(song.lyrics);

  document.querySelectorAll(".song-btn").forEach((btn) => {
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

function resetSongSelection() {
  activeSong = null;
  isClosingSong = false;
  document.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.remove("active");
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
    btn.textContent = song.title;

    if (activeSong && song.title === activeSong.title) {
      btn.classList.add("active");
    }

    btn.addEventListener("click", () => openSong(song));
    songListEl.appendChild(btn);
  });
}

async function loadSongs() {
  const sheetId = getSavedSheetId();
  if (!sheetId) {
    songListEl.textContent = "Bitte unten rechts über das Zahnrad die Sheet-ID eingeben.";
    navigateTo("view-settings");
    return;
  }

  songListEl.textContent = "Lade Lieder...";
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

    allSongs = rows
      .slice(1)
      .filter((row) => row[0] && row[0].trim() !== "")
      .map((row) => ({
        title: row[0].trim(),
        lyrics: (row[1] || "Kein Liedtext vorhanden.").trim(),
      }));

    renderSongButtons(songSearchEl ? songSearchEl.value : "");
  } catch (error) {
    console.error(error);
    songListEl.textContent =
      "Fehler beim Laden. Prüfe Sheet-ID, Freigabe („Jeder mit dem Link: Betrachter“) und Konsole (F12).";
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
  navigateTo("view-home");
  loadSongs();
}

colorSwatches.forEach((btn) => {
  btn.addEventListener("click", () => {
    selectColor(btn.dataset.color);
  });
});

if (addHighlightBtn) {
  addHighlightBtn.addEventListener("click", handleAddHighlightRule);
}

if (highlightWordsInputEl) {
  highlightWordsInputEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddHighlightRule();
    }
  });
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target;
    if (target !== "view-home") {
      resetSongSelection();
      lyricsViewEl.classList.remove("open", "song-opening", "song-closing");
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

if (reloadBtn) {
  reloadBtn.addEventListener("click", loadSongs);
}

renderHighlightRulesList();

if (!getSavedSheetId()) {
  navigateTo("view-settings");
} else {
  navigateTo("view-home");
  loadSongs();
}