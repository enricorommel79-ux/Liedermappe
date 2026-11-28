const STORAGE_KEY_SHEET_ID = "liedermappe_sheet_id_v1";
const CACHE_NAME = "liedermappe-sheet-cache-v1";

// Optional: falls nicht das erste Tabellenblatt genutzt werden soll, die gid angeben (sonst leer lassen "")
const SHEET_GID = "";

const songListEl = document.getElementById("song-list");
const songSearchEl = document.getElementById("song-search");
const lyricsViewEl = document.getElementById("lyrics-view");
const backBtn = document.getElementById("back-btn");
const songTitleEl = document.getElementById("song-title");
const songLyricsEl = document.getElementById("song-lyrics");
const reloadBtn = document.getElementById("reload-btn");
const editIdBtn = document.getElementById("edit-id-btn");

const sheetModalEl = document.getElementById("sheet-modal");
const sheetIdInputEl = document.getElementById("sheet-id-input");
const saveSheetIdBtn = document.getElementById("save-sheet-id-btn");
const modalErrorEl = document.getElementById("modal-error");

let allSongs = [];
let activeSongTitle = "";
let isClosingMobileSong = false;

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

function openSheetModal(prefillValue = "") {
  if (!sheetModalEl) return;
  modalErrorEl?.classList.add("hidden");
  if (sheetIdInputEl) {
    sheetIdInputEl.value = prefillValue;
  }
  sheetModalEl.classList.remove("hidden");
  setTimeout(() => sheetIdInputEl?.focus(), 50);
}

function closeSheetModal() {
  sheetModalEl?.classList.add("hidden");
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
  activeSongTitle = song.title;
  songTitleEl.textContent = song.title;
  songLyricsEl.textContent = song.lyrics;

  document.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.title === song.title);
  });

  if (window.matchMedia("(max-width: 1024px)").matches) {
    isClosingMobileSong = false;
    lyricsViewEl.classList.remove("song-closing");
    lyricsViewEl.classList.add("open");

    lyricsViewEl.classList.remove("song-opening");
    void lyricsViewEl.offsetWidth;
    lyricsViewEl.classList.add("song-opening");

    const editorContentEl = lyricsViewEl.querySelector(".editor-content");
    if (editorContentEl) editorContentEl.scrollTop = 0;
  }
}

function closeMobileSong() {
  if (isClosingMobileSong || !lyricsViewEl.classList.contains("open")) {
    return;
  }

  isClosingMobileSong = true;
  activeSongTitle = "";

  document.querySelectorAll(".song-btn").forEach((btn) => {
    btn.classList.remove("active");
  });

  lyricsViewEl.classList.remove("song-opening");
  void lyricsViewEl.offsetWidth;
  lyricsViewEl.classList.add("song-closing");

  const finishClose = () => {
    if (!isClosingMobileSong) return;
    isClosingMobileSong = false;
    lyricsViewEl.classList.remove("song-closing");
    lyricsViewEl.classList.remove("open");
  };

  const handleAnimationEnd = (event) => {
    if (event.target === lyricsViewEl) {
      lyricsViewEl.removeEventListener("animationend", handleAnimationEnd);
      finishClose();
    }
  };

  lyricsViewEl.addEventListener("animationend", handleAnimationEnd);

  setTimeout(() => {
    lyricsViewEl.removeEventListener("animationend", handleAnimationEnd);
    finishClose();
  }, 320);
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

    if (song.title === activeSongTitle) {
      btn.classList.add("active");
    }

    btn.addEventListener("click", () => openSong(song));
    songListEl.appendChild(btn);
  });
}

async function loadSongs() {
  const sheetId = getSavedSheetId();
  if (!sheetId) {
    songListEl.textContent = "Bitte im Popup die Sheet-ID eingeben.";
    openSheetModal("");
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
  closeSheetModal();
  loadSongs();
}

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

if (editIdBtn) {
  editIdBtn.addEventListener("click", () => {
    openSheetModal(getSavedSheetId());
  });
}

if (sheetModalEl) {
  sheetModalEl.addEventListener("click", (event) => {
    if (event.target === sheetModalEl && getSavedSheetId()) {
      closeSheetModal();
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

if (!getSavedSheetId()) {
  openSheetModal("");
} else {
  loadSongs();
}