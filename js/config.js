/* ==========================================================================
   1. KONSTANTEN, KONFIGURATION & BEGRIFFS-ZUORDNUNGEN
   ========================================================================== */
const STORAGE_KEY_SHEET_ID = "liedermappe_sheet_id_v1";
const STORAGE_KEY_SECTION_COLORS = "liedermappe_section_colors_v2";
const STORAGE_KEY_WEBAPP_URL = "liedermappe_webapp_url_v1";
const STORAGE_KEY_PEN_AUTH = "liedermappe_pen_auth_v1";
const STORAGE_KEY_SETLIST = "liedermappe_setlist_v1";
const CACHE_NAME = "liedermappe-sheet-cache-v1";
const PEN_AUTH_CACHE_KEY = "/__liedermappe_pen_auth__";
const SHEET_GID = "";
const AUTO_SYNC_INTERVAL_MS = 15000;

const DOWNLOAD_TIMEOUT_MS = 15000;
const DOWNLOAD_COOLDOWN_MS = 30000;
const STORAGE_KEY_CACHED_CSV = "liedermappe_cached_csv_v1";

const APP_VERSION_NAME = "2.1.0";

// Begriffs-Zuordnung für Import & Textanalyse (einfach erweiterbar)
// Format: "eingabe-begriff (kleingeschrieben)": "Zielbegriff in der App"
const CUSTOM_SECTION_MAPPINGS = {
  "verse": "Vers",
  "vers": "Vers",
  "strophe": "Vers",
  "chorus": "Chorus",
  "refrain": "Chorus",
  "pre-chorus": "Pre-Chorus",
  "prechorus": "Pre-Chorus",
  "bridge": "Bridge",
  "intro": "Intro",
  "outro": "Outro",
  "ending": "Outro",
  "Ending": "Outro",
  "interlude": "Interlude",
  "Instrumental": "Instrumental",
  "instrumental": "Instrumental",
  "tag": "Tag",
  "coda": "Coda",
  "part": "Part",

  // Hier eigene Begriffe ergänzen, z. B.:
  // "zwischenspiel": "Interlude",
  // "spontan": "Bridge",
  // "ending": "Outro",
};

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
  { id: "instrumental", label: "Instrumental", defaultColor: "c10", pattern: /^(?:instrumental|Instrumental)\b/i }
];

const VIEW_TITLES = {
  "view-pen": "Bearbeiten",
  "view-home": "Liedermappe",
  "view-setlist": "Setliste",
  "view-settings": "Einstellungen",
};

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

    // 2. Lied in Spalte A bis C komplett loeschen (Spalte D bleibt unberuehrt)
    if (action === "delete") {
      if (matchedRowIndex !== -1) {
        const rangeAC = sheet.getRange(matchedRowIndex, 1, 1, 3);
        rangeAC.clearContent();
        rangeAC.deleteCells(SpreadsheetApp.Dimension.ROWS);
        return jsonResponse({ ok: true, action: "delete", title: songTitle });
      }
      return jsonResponse({ ok: false, error: "Lied im Sheet nicht gefunden." });
    }

    // 3. Lied speichern:
    // Spalte A (1) = Titel
    // Spalte B (2) = bereinigter Liedtext (ohne Akkorde)
    // Spalte C (3) = Akkordliedtext (mit [Akkord]-Tags)
    const rawLyrics = String(data.lyrics || "");
    const rawChordLyrics = data.chordLyrics !== undefined ? String(data.chordLyrics || "") : "";

    let plainLyrics = "";
    let chordLyrics = "";

    if (rawChordLyrics.trim() !== "") {
      chordLyrics = rawChordLyrics.trim();
      plainLyrics = cleanPlainLyrics(rawLyrics || chordLyrics);
    } else if (hasChords(rawLyrics)) {
      chordLyrics = rawLyrics.trim();
      plainLyrics = cleanPlainLyrics(rawLyrics);
    } else {
      plainLyrics = cleanPlainLyrics(rawLyrics);
      chordLyrics = "";
    }

    if (matchedRowIndex !== -1) {
      sheet.getRange(matchedRowIndex, 1).setValue(songTitle);
      sheet.getRange(matchedRowIndex, 2).setValue(plainLyrics);
      sheet.getRange(matchedRowIndex, 3).setValue(chordLyrics);
      return jsonResponse({
        ok: true,
        action: "update",
        row: matchedRowIndex,
        title: songTitle,
      });
    }

    // Naechste freie Zeile in Spalte A ermitteln (ab Zeile 2)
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
    sheet.getRange(targetRow, 2).setValue(plainLyrics);
    sheet.getRange(targetRow, 3).setValue(chordLyrics);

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

function hasChords(text) {
  return /\[[A-GH][#b]?(?:m|maj|min|sus|dim|aug|add|\d|\/[A-GH][#b]?)*\]/.test(
    String(text || "")
  );
}

function cleanPlainLyrics(text) {
  const withoutChords = String(text || "")
    .replace(/\[[^\]]+\]/g, "")
    .replace(/\r\n/g, "\n");

  const lines = withoutChords.split("\n").map((line) => {
    let cleaned = line
      .replace(/^\s*[-–—]+\s*/, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim();

    cleaned = cleaned.replace(/^[-–—•·]+\s*/, "").trim();
    return cleaned;
  });

  const compacted = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isEmpty = line === "";
    const prevIsEmpty = compacted.length > 0 && compacted[compacted.length - 1] === "";
    if (isEmpty && prevIsEmpty) continue;
    compacted.push(line);
  }

  return compacted.join("\n").replace(/^\n+|\n+$/g, "");
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}`;