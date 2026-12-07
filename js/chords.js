/* ==========================================================================
   AKKORD-PARSER, TRANSPONIERER & RENDERING
   ========================================================================== */
const STORAGE_KEY_SHOW_CHORDS = "liedermappe_show_chords_v1";

const CHROMATIC_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const CHROMATIC_FLAT  = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

const NOTE_TO_INDEX = {
  "C": 0, "B#": 0,
  "C#": 1, "DB": 1,
  "D": 2,
  "D#": 3, "EB": 3,
  "E": 4, "FB": 4,
  "F": 5, "E#": 5,
  "F#": 6, "GB": 6,
  "G": 7,
  "G#": 8, "AB": 8,
  "A": 9,
  "A#": 10, "BB": 10, "B": 11, "H": 11
};

let showChordsEnabled = loadShowChordsPref();
let currentTransposeSteps = 0;

function loadShowChordsPref() {
  try {
    return localStorage.getItem(STORAGE_KEY_SHOW_CHORDS) === "1";
  } catch (_) {
    return false;
  }
}

function saveShowChordsPref(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY_SHOW_CHORDS, enabled ? "1" : "0");
  } catch (_) {}
}

function songHasChords(lyricsText) {
  return /\[[A-GH][#b]?(?:m|maj|min|sus|dim|aug|add|\d|\/[A-GH][#b]?)*\]/.test(
    String(lyricsText || "")
  );
}

function stripChordsFromText(lyricsText) {
  return String(lyricsText || "").replace(/\[[^\]]+\]/g, "");
}

function transposeSingleNote(noteRaw, steps, preferFlat = false) {
  const normalized = noteRaw.charAt(0).toUpperCase() + noteRaw.slice(1);
  const idx = NOTE_TO_INDEX[normalized.toUpperCase()];
  if (idx === undefined) return noteRaw;

  const shifted = ((idx + steps) % 12 + 12) % 12;
  const scale = preferFlat ? CHROMATIC_FLAT : CHROMATIC_SHARP;
  const result = scale[shifted];

  // Deutsches "H" beibehalten, falls im Original H genutzt wurde
  if (noteRaw.charAt(0).toUpperCase() === "H" && result === "B") {
    return "H";
  }
  return result;
}

function transposeChordSymbol(chordText, steps) {
  const clean = String(chordText || "").trim();
  if (!clean || steps === 0) return clean;

  return clean
    .split("/")
    .map((part) => {
      const match = part.match(/^([A-GH][#b]?)(.*)$/);
      if (!match) return part;
      const root = match[1];
      const suffix = match[2] || "";
      const preferFlat = root.includes("b") || root === "F";
      return transposeSingleNote(root, steps, preferFlat) + suffix;
    })
    .join("/");
}

function renderChordLineHtml(line, transposeSteps = 0) {
  const tokenRegex = /\[([^\]]+)\]([^\[]*)/g;
  let match;
  let lastIndex = 0;
  let html = "";

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      html += escapeHtml(line.slice(lastIndex, match.index));
    }

    const chord = transposeChordSymbol(match[1], transposeSteps);
    const lyricSegment = match[2] || "";

    // Erstes Wort bzw. Zeichen an den Akkord binden, Rest normal anhängen
    const wordMatch = lyricSegment.match(/^(\S+)([\s\S]*)$/);
    if (wordMatch) {
      html += `<span class="chord-token"><span class="chord-label">${escapeHtml(chord)}</span><span>${escapeHtml(wordMatch[1])}</span></span>${escapeHtml(wordMatch[2])}`;
    } else {
      html += `<span class="chord-token"><span class="chord-label">${escapeHtml(chord)}</span><span>&nbsp;</span></span>${escapeHtml(lyricSegment)}`;
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    html += escapeHtml(line.slice(lastIndex));
  }

  return html;
}

function cleanPlainLyricsText(rawText) {
  const withoutChords = stripChordsFromText(rawText).replace(/\r\n/g, "\n");

  return withoutChords
    .split("\n")
    .map((line) => {
      let cleaned = line
        // Silbentrennungs-Bindestriche wie "Al - lein" oder "be - wegt" zusammenfügen
        .replace(/([A-Za-zÄÖÜäöüß])\s*[-–—]+\s*([A-Za-zÄÖÜäöüß])/g, "$1$2")
        // Führende Bindestriche / Trennzeichen am Zeilenanfang entfernen
        .replace(/^\s*[-–—•·]+\s*/, "")
        // Mehrere Leerzeichen/Tabs zu einem Leerzeichen zusammenfassen
        .replace(/[ \t]{2,}/g, " ")
        .trim();

      cleaned = cleaned.replace(/^[-–—•·]+\s*/, "").trim();
      return cleaned;
    })
    .reduce((acc, line) => {
      const isEmpty = line === "";
      const prevIsEmpty = acc.length > 0 && acc[acc.length - 1] === "";
      if (isEmpty && prevIsEmpty) return acc;
      acc.push(line);
      return acc;
    }, [])
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

function filterChordOnlyLinesForPlainView(rawText) {
  const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");

  return lines
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return true; // normale Leerzeilen vorerst behalten
      if (!songHasChords(trimmed)) return true; // normaler Liedtext bleibt immer drin

      // Zeile hat Akkorde: prüfen, ob nach Entfernen aller [Akkorde] und Satz-/Trennzeichen noch Text übrig bleibt
      const withoutChords = stripChordsFromText(trimmed)
        .replace(/[\s\-–—•·|/,.:;]+/g, "")
        .trim();

      return withoutChords.length > 0;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}