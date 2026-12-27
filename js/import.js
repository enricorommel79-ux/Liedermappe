/* ==========================================================================
   PROPRESENTER-, OPENLP- & TEXT-IMPORT
   ========================================================================== */
function openImportSourceModal() {
  openAnimatedModal(importSourceModalEl);
}

function closeImportSourceModal() {
  closeAnimatedModal(importSourceModalEl);
}

function openTextImportModal() {
  textImportModalErrorEl?.classList.add("hidden");
  if (importSongTitleInputEl) importSongTitleInputEl.value = "";
  if (importRawTextTextareaEl) importRawTextTextareaEl.value = "";
  openAnimatedModal(textImportModalEl);
  window.setTimeout(() => {
    importRawTextTextareaEl?.focus();
  }, 30);
}

function closeTextImportModal() {
  closeAnimatedModal(textImportModalEl, () => {
    textImportModalErrorEl?.classList.add("hidden");
  });
}

function decodeRtfToText(rtfString) {
  if (!rtfString || !rtfString.includes("\\rtf")) {
    return String(rtfString || "").trim();
  }

  const text = String(rtfString)
    .replace(/\\par[d]?\b/g, "\n")
    .replace(/\\line\b/g, "\n")
    .replace(/\\tab\b/g, " ")
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => {
      try {
        return decodeURIComponent(`%${hex}`);
      } catch (_) {
        return String.fromCharCode(parseInt(hex, 16));
      }
    })
    .replace(/\\u(-?\d+)\??/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n < 0 ? n + 65536 : n) : "";
    })
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, "")
    .replace(/[{}]/g, "")
    .replace(/\r\n/g, "\n");

  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

function decodeProRtfBlock(rtfRaw) {
  if (!rtfRaw || !rtfRaw.includes("\\rtf")) {
    return "";
  }

  let s = String(rtfRaw)
    .replace(/\{\\fonttbl[\s\S]*?\}\s*/g, "")
    .replace(/\{\\colortbl[\s\S]*?\}\s*/g, "")
    .replace(/\{\\\*\\expandedcolortbl[\s\S]*?\}\s*/g, "")
    .replace(/\{\\listtable[\s\S]*?\}\s*/g, "")
    .replace(/\{\\\*\\listoverridetable[\s\S]*?\}\s*/g, "");

  s = s.replace(/\\\*|\*(?=\s*(?:\\|[A-Za-zÄÖÜäöüß]))/g, " ");
  s = s.replace(/\\par[d]?\b/g, "\n").replace(/\\line\b/g, "\n");

  s = s.replace(/\\u(-?\d+)\s*\??(?=\s|$|[A-Za-zÄÖÜäöüß0-9.,!?;:'"()\-–—/&])/g, (_, numStr) => {
    const code = Number(numStr);
    return Number.isFinite(code) ? String.fromCharCode(code < 0 ? code + 65536 : code) : "";
  });

  s = s.replace(/\\u(-?\d+)\?./g, (_, numStr) => {
    const code = Number(numStr);
    return Number.isFinite(code) ? String.fromCharCode(code < 0 ? code + 65536 : code) : "";
  });

  s = s.replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => {
    try {
      return decodeURIComponent(`%${hex}`);
    } catch (_) {
      return String.fromCharCode(parseInt(hex, 16));
    }
  });

  s = s.replace(/\\[a-zA-Z]+-?\d*\s?/g, "");
  s = s.replace(/[{}]/g, "").replace(/\\+/g, "");

  const lines = s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^\*+\s*/, "").replace(/\s+/g, " ").trim())
    .filter((line) => {
      if (!line || line === "*") return false;
      if (/^(ArialMT|ArialR|HelveticaNeue|HelveticaNeueR|Regular|Text)$/i.test(line)) {
        return false;
      }
      if (/^[\d\s|!\-`h@"+:()[\].,;]+$/.test(line) && !/[A-Za-zÄÖÜäöüß]{2,}/.test(line)) {
        return false;
      }
      return true;
    });

  return lines.join("\n").trim();
}

function parsePro6XmlText(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  if (doc.querySelector("parsererror")) {
    return null;
  }

  const groups = Array.from(doc.querySelectorAll("RVSlideGrouping"));
  const slides = Array.from(doc.querySelectorAll("RVDisplaySlide"));

  const slideTextByUuid = new Map();
  slides.forEach((slide, idx) => {
    const uuid = (slide.getAttribute("UUID") || slide.getAttribute("uuid") || `slide-${idx}`).trim();
    const rtfNodes = Array.from(slide.querySelectorAll("NSString, RTFData, string"));
    const parts = [];

    rtfNodes.forEach((node) => {
      const raw = (node.textContent || "").trim();
      if (!raw) return;
      const decoded = raw.includes("\\rtf") ? decodeRtfToText(raw) : raw;
      if (decoded && !parts.includes(decoded)) {
        parts.push(decoded);
      }
    });

    slideTextByUuid.set(uuid, parts.join("\n").trim());
  });

  const sections = [];

  if (groups.length > 0) {
    groups.forEach((group, idx) => {
      const rawName = group.getAttribute("name") || group.getAttribute("label") || `Teil ${idx + 1}`;
      const label = normalizeProLabel(rawName, idx);

      const slideRefs = Array.from(group.querySelectorAll("RVSlideRef, slide"));
      const bodyParts = [];

      slideRefs.forEach((ref) => {
        const id = (
          ref.getAttribute("id") ||
          ref.getAttribute("UUID") ||
          ref.getAttribute("uuid") ||
          ""
        ).trim();
        const text = slideTextByUuid.get(id);
        if (text && !bodyParts.includes(text)) {
          bodyParts.push(text);
        }
      });

      const body = bodyParts.join("\n\n").trim();
      if (body) {
        sections.push({ id: sections.length, label, body, hidden: false });
      }
    });
  }

  if (sections.length === 0) {
    const combinedText = Array.from(slideTextByUuid.values()).join("\n\n").trim();
    return parseSongSections(combinedText);
  }

  return sections;
}

function extractBalancedRtfBlocks(rawString) {
  const blocks = [];
  let searchPos = 0;

  while (searchPos < rawString.length) {
    const startIdx = rawString.indexOf("{\\rtf", searchPos);
    if (startIdx === -1) break;

    let depth = 0;
    let endIdx = -1;
    let inEscape = false;

    for (let i = startIdx; i < rawString.length; i++) {
      const ch = rawString[i];
      if (inEscape) {
        inEscape = false;
        continue;
      }
      if (ch === "\\") {
        inEscape = true;
        continue;
      }
      if (ch === "{") {
        depth++;
      } else if (ch === "}") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }

    if (endIdx !== -1) {
      blocks.push(rawString.slice(startIdx, endIdx + 1));
      searchPos = endIdx + 1;
    } else {
      searchPos = startIdx + 5;
    }
  }

  return blocks;
}

function mergeDuplicateProSections(rawSections) {
  const merged = [];
  const indexByLabel = new Map();

  for (const sec of rawSections) {
    const cleanLabel = (sec.label || "").trim();
    const cleanBody = (sec.body || "").trim();
    if (!cleanBody) continue;

    const key = cleanLabel.toLowerCase();
    if (indexByLabel.has(key)) {
      const existing = merged[indexByLabel.get(key)];
      const existingLines = existing.body.split("\n").map((l) => l.trim());
      const newUniqueLines = cleanBody
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !existingLines.includes(l));

      if (newUniqueLines.length > 0) {
        existing.body = `${existing.body}\n${newUniqueLines.join("\n")}`.trim();
      }
    } else {
      indexByLabel.set(key, merged.length);
      merged.push({
        id: merged.length,
        label: cleanLabel || `Vers ${merged.length + 1}`,
        body: cleanBody,
        hidden: false,
      });
    }
  }

  return merged.map((sec, idx) => ({ ...sec, id: idx }));
}

function extractTextBlocksFromProBinary(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const decoder = new TextDecoder("latin1");
  const rawString = decoder.decode(bytes);

  const keysPattern = getKnownSectionKeywords().map(escapeRegExp).join("|");
  const groupRegex = new RegExp(`\\b((?:${keysPattern})(?:\\s*[0-9A-Za-z_-]+)?)\\b`, "gi");

  const groupMatches = [];
  let gMatch;
  while ((gMatch = groupRegex.exec(rawString)) !== null) {
    const rawGroupName = gMatch[1].trim();
    const pos = gMatch.index;
    const afterText = rawString.slice(pos + gMatch[0].length, pos + gMatch[0].length + 260);
    const uuids =
      afterText.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) || [];

    if (uuids.length > 0) {
      groupMatches.push({
        label: normalizeProLabel(rawGroupName, groupMatches.length),
        uuids,
      });
    }
  }

  const rawRtfList = extractBalancedRtfBlocks(rawString);
  const rtfBlocks = [];

  for (const rawRtf of rawRtfList) {
    const decoded = decodeProRtfBlock(rawRtf);
    if (decoded && decoded.length >= 3 && !rtfBlocks.includes(decoded)) {
      rtfBlocks.push(decoded);
    }
  }

  if (rtfBlocks.length === 0) {
    return [];
  }

  if (groupMatches.length > 0) {
    const sections = [];
    const totalBlocks = rtfBlocks.length;
    const groupCount = groupMatches.length;

    let cursor = 0;
    for (let i = 0; i < groupCount; i++) {
      const remainingGroups = groupCount - i;
      const remainingBlocks = totalBlocks - cursor;
      const takeCount = Math.max(1, Math.round(remainingBlocks / remainingGroups));
      const slice = rtfBlocks.slice(cursor, cursor + takeCount);
      cursor += takeCount;

      if (slice.length > 0) {
        sections.push({
          id: sections.length,
          label: groupMatches[i].label,
          body: slice.join("\n").trim(),
          hidden: false,
        });
      }
    }

    if (cursor < totalBlocks && sections.length > 0) {
      const extra = rtfBlocks.slice(cursor).join("\n").trim();
      if (extra) {
        sections[sections.length - 1].body =
          `${sections[sections.length - 1].body}\n${extra}`.trim();
      }
    }

    return mergeDuplicateProSections(sections);
  }

  return mergeDuplicateProSections(
    rtfBlocks.map((block, idx) => ({
      id: idx,
      label: `Vers ${idx + 1}`,
      body: block,
      hidden: false,
    }))
  );
}

function startEditingImportedSong(title, sections, statusMessage, isError = false) {
  isCreatingNewSong = true;
  editingSong = {
    title,
    lyrics: "",
    chordLyrics: "",
    tags: [],
    arrangements: [],
    isNew: true,
  };
  currentSections = sections.map((sec, idx) => ({
    id: idx,
    label: normalizeProLabel(sec.label, idx),
    body: sec.body,
    chordBody: sec.chordBody ?? sec.body ?? "",
    hidden: Boolean(sec.hidden),
  }));
  currentOrderIndices = currentSections.map((_, idx) => idx);
  selectedSectionIdx = currentOrderIndices[0] ?? 0;

  updatePenPickerLabel("");
  closeTextImportModal();
  closeImportSourceModal();
  closeNewSongModal();
  syncPenSongSelectCardVisibility();
  renderArrangementChips();
  setPenStatus(statusMessage, isError);
}

async function handlePropresenterFileSelected(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const baseTitle = file.name.replace(/\.(pro6|pro)$/i, "").trim() || "Importiertes Lied";
  let parsedSections = [];

  try {
    if (/\.pro6$/i.test(file.name)) {
      const xmlText = await file.text();
      parsedSections = parsePro6XmlText(xmlText) || [];
    } else {
      const buffer = await file.arrayBuffer();
      parsedSections = extractTextBlocksFromProBinary(buffer);
    }
  } catch (err) {
    console.warn("ProPresenter-Import fehlgeschlagen:", err);
  } finally {
    propresenterFileInputEl.value = "";
  }

  if (!parsedSections.length) {
    startEditingImportedSong(
      baseTitle,
      [
        { id: 0, label: "Vers 1", body: "", hidden: false },
        { id: 1, label: "Chorus", body: "", hidden: false },
      ],
      `Datei „${file.name}“ geladen – Text konnte nicht automatisch getrennt werden. Bitte Abschnitte prüfen.`,
      true
    );
    return;
  }

  startEditingImportedSong(
    baseTitle,
    parsedSections,
    `„${baseTitle}“ aus ProPresenter importiert (${parsedSections.length} Abschnitte). Prüfen und speichern.`
  );
}

function analyzeImportedSongText(rawText, explicitTitle = "") {
  const normalized = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return { title: explicitTitle.trim() || "Neues Lied", sections: [] };
  }

  let title = explicitTitle.trim();
  const lines = normalized.split("\n");

  const firstLine = (lines[0] || "").trim();
  const secondLine = (lines[1] || "").trim();
  if (
    !title &&
    firstLine &&
    firstLine.length <= 65 &&
    secondLine === "" &&
    !isRecognizedSectionHeading(firstLine, "", lines[2] || "", true)
  ) {
    title = firstLine;
    lines.splice(0, 2);
  }

  if (!title) {
    title = "Importiertes Lied";
  }

  const bodyText = lines.join("\n").trim();
  let sections = parseSongSections(bodyText).map((sec, idx) => ({
    id: idx,
    label: normalizeProLabel(sec.label, idx),
    body: sec.body,
    hidden: false,
  }));

  if (sections.length === 0 && bodyText) {
    const blocks = bodyText
      .split(/\n\s*\n+/)
      .map((b) => b.trim())
      .filter(Boolean);

    sections = blocks.map((block, idx) => ({
      id: idx,
      label: `Vers ${idx + 1}`,
      body: block,
      hidden: false,
    }));
  }

  return { title, sections };
}

function handleAnalyzeImportText() {
  const rawText = (importRawTextTextareaEl?.value || "").trim();
  const explicitTitle = (importSongTitleInputEl?.value || "").trim();

  if (!rawText) {
    textImportModalErrorEl?.classList.remove("hidden");
    importRawTextTextareaEl?.focus();
    return;
  }

  textImportModalErrorEl?.classList.add("hidden");
  const { title, sections } = analyzeImportedSongText(rawText, explicitTitle);

  if (!sections.length) {
    textImportModalErrorEl?.classList.remove("hidden");
    return;
  }

  startEditingImportedSong(
    title,
    sections,
    `Text für „${title}“ analysiert (${sections.length} Abschnitte). Prüfen und speichern.`
  );
}

function mapOpenLpVerseKeyToLabel(rawKey, rawLabel = "", fallbackIndex = 0) {
  const cleanLabel = String(rawLabel || "").trim();
  const key = String(rawKey || "")
    .trim()
    .toLowerCase();

  if (cleanLabel) {
    const typePrefixMap = {
      v: "Vers",
      c: "Chorus",
      p: "Pre-Chorus",
      b: "Bridge",
      i: "Intro",
      o: "Outro",
      e: "Outro",
      t: "Tag",
    };
    const prefix = key.charAt(0);
    if (typePrefixMap[prefix] && /^\d+$/.test(cleanLabel)) {
      return normalizeProLabel(`${typePrefixMap[prefix]} ${cleanLabel}`, fallbackIndex);
    }
    return normalizeProLabel(cleanLabel, fallbackIndex);
  }

  const match = key.match(/^([a-z]+)(\d*)$/);
  if (match) {
    const kind = match[1];
    const num = match[2];

    const kindMap = {
      v: "Vers",
      c: "Chorus",
      p: "Pre-Chorus",
      b: "Bridge",
      i: "Intro",
      o: "Outro",
      e: "Outro",
      t: "Tag",
    };

    if (kindMap[kind]) {
      return normalizeProLabel(num ? `${kindMap[kind]} ${num}` : kindMap[kind], fallbackIndex);
    }
  }

  return normalizeProLabel(key || `Teil ${fallbackIndex + 1}`, fallbackIndex);
}

function decodeOpenLpLinesHtml(linesElement) {
  if (!linesElement) return "";

  const cloned = linesElement.cloneNode(true);
  cloned.querySelectorAll("br").forEach((br) => {
    br.replaceWith("\n");
  });

  const rawText = cloned.textContent || "";
  return rawText
    .replace(/\[---\]/g, "\n")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();
}

function parseOpenLpXmlText(xmlText, fallbackTitle = "Importiertes Lied") {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  if (doc.querySelector("parsererror")) {
    return null;
  }

  const songEl = doc.querySelector("song");
  if (!songEl) {
    return null;
  }

  const titleEl = songEl.querySelector("properties > titles > title");
  const title = (titleEl?.textContent || "").trim() || fallbackTitle;

  const verseElements = Array.from(songEl.querySelectorAll("lyrics > verse"));
  if (verseElements.length === 0) {
    return null;
  }

  const sectionByKey = new Map();
  const sections = [];

  verseElements.forEach((verseEl, idx) => {
    const rawName = (verseEl.getAttribute("name") || `v${idx + 1}`).trim();
    const rawLabel = (verseEl.getAttribute("label") || "").trim();
    const linesEl = verseEl.querySelector("lines");
    const body = decodeOpenLpLinesHtml(linesEl);

    if (!body) return;

    const label = mapOpenLpVerseKeyToLabel(rawName, rawLabel, sections.length);
    const sectionIndex = sections.length;

    sections.push({
      id: sectionIndex,
      label,
      body,
      hidden: false,
    });

    const normalizedKey = rawName.toLowerCase();
    if (!sectionByKey.has(normalizedKey)) {
      sectionByKey.set(normalizedKey, sectionIndex);
    }
  });

  if (sections.length === 0) {
    return null;
  }

  const verseOrderText = (songEl.querySelector("properties > verseOrder")?.textContent || "").trim();
  let orderIndices = sections.map((_, idx) => idx);

  if (verseOrderText) {
    const tokens = verseOrderText
      .split(/\s+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const mappedOrder = tokens
      .map((token) => sectionByKey.get(token))
      .filter((idx) => typeof idx === "number");

    if (mappedOrder.length > 0) {
      orderIndices = mappedOrder;
    }
  }

  return { title, sections, orderIndices };
}

async function handleOpenLpFileSelected(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const fallbackTitle = file.name.replace(/\.xml$/i, "").trim() || "Importiertes Lied";

  try {
    const xmlText = await file.text();
    const parsed = parseOpenLpXmlText(xmlText, fallbackTitle);

    if (!parsed || !parsed.sections.length) {
      setPenStatus(
        `OpenLP-Datei „${file.name}“ konnte nicht als gültiger Song gelesen werden.`,
        true
      );
      return;
    }

    startEditingImportedSong(
      parsed.title,
      parsed.sections,
      `„${parsed.title}“ aus OpenLP importiert (${parsed.sections.length} Abschnitte). Prüfen und speichern.`
    );

    if (Array.isArray(parsed.orderIndices) && parsed.orderIndices.length > 0) {
      currentOrderIndices = parsed.orderIndices.slice();
      selectedSectionIdx = currentOrderIndices[0];
      renderArrangementChips();
    }
  } catch (err) {
    console.warn("OpenLP-Import fehlgeschlagen:", err);
    setPenStatus("Fehler beim Lesen der OpenLP-XML-Datei.", true);
  } finally {
    event.target.value = "";
  }
}

function mapChordProSectionDirective(rawDirective, fallbackIndex = 0) {
  const clean = String(rawDirective || "")
    .replace(/^(?:start_of_|s)/i, "")
    .replace(/_/g, " ")
    .trim()
    .toLowerCase();

  const map = {
    verse: "Vers",
    v: "Vers",
    chorus: "Chorus",
    c: "Chorus",
    bridge: "Bridge",
    b: "Bridge",
    prechorus: "Pre-Chorus",
    "pre chorus": "Pre-Chorus",
    intro: "Intro",
    outro: "Outro",
    instrumental: "Instrumental",
    interlude: "Interlude",
    tag: "Tag",
    coda: "Coda",
  };

  const base = map[clean] || normalizeProLabel(clean, fallbackIndex);
  return normalizeProLabel(base, fallbackIndex);
}

function isChordProEndDirective(directiveName) {
  return /^(?:end_of_|e(?:v|c|b|p)?$)/i.test(String(directiveName || "").trim());
}

function isChordProStartDirective(directiveName) {
  const clean = String(directiveName || "").trim().toLowerCase();
  if (/^(?:start_of_|s(?:v|c|b|p)$)/i.test(clean)) return true;
  return /^(?:verse|chorus|bridge|pre-?chorus|intro|outro|instrumental|interlude|tag|coda)\b/i.test(clean);
}

function parseChordProText(rawText, fallbackTitle = "Importiertes Lied") {
  const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");

  let title = "";
  let currentLabel = "";
  let currentChordLines = [];
  const sections = [];

  const flushSection = () => {
    const chordBody = currentChordLines
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    const plainBody = cleanPlainLyricsText(chordBody);

    if (chordBody || plainBody) {
      const label = currentLabel
        ? normalizeProLabel(currentLabel, sections.length)
        : `Vers ${sections.length + 1}`;
      sections.push({
        id: sections.length,
        label,
        body: plainBody,
        chordBody,
        hidden: false,
      });
    }
    currentChordLines = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (/^#/.test(trimmed)) {
      continue;
    }

    const directiveMatch = trimmed.match(/^\{([^:}]+)(?::\s*(.*?))?\s*\}$/);
    if (directiveMatch) {
      const dirName = directiveMatch[1].trim().toLowerCase();
      const dirValue = (directiveMatch[2] || "").trim();

      if (dirName === "t" || dirName === "title") {
        if (dirValue) title = dirValue;
        continue;
      }

      if (dirName === "st" || dirName === "subtitle" || dirName === "artist") {
        continue;
      }

      if (dirName === "c" || dirName === "comment" || dirName === "ci") {
        if (dirValue) {
          flushSection();
          currentLabel = normalizeProLabel(dirValue, sections.length);
        }
        continue;
      }

      if (isChordProEndDirective(dirName)) {
        flushSection();
        currentLabel = "";
        continue;
      }

      if (isChordProStartDirective(dirName)) {
        flushSection();
        currentLabel = dirValue
          ? normalizeProLabel(dirValue, sections.length)
          : mapChordProSectionDirective(dirName, sections.length);
        continue;
      }

      continue;
    }

    if (trimmed === "") {
      if (!currentLabel && currentChordLines.length > 0) {
        flushSection();
      } else if (
        currentChordLines.length > 0 &&
        currentChordLines[currentChordLines.length - 1] !== ""
      ) {
        currentChordLines.push("");
      }
      continue;
    }

    if (
      currentChordLines.length === 0 &&
      isRecognizedSectionHeading(rawLine, "", "", sections.length === 0 && !currentLabel)
    ) {
      flushSection();
      currentLabel = normalizeProLabel(trimmed.replace(/[:\-–—]+$/, "").trim(), sections.length);
      continue;
    }

    currentChordLines.push(rawLine.trimEnd());
  }

  flushSection();

  const resolvedTitle = title || fallbackTitle || "Importiertes Lied";
  return { title: resolvedTitle, sections };
}

async function handleChordProFileSelected(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const fallbackTitle =
    file.name.replace(/\.(cho|crd|chordpro|pro|txt)$/i, "").trim() || "Importiertes Lied";

  try {
    const text = await file.text();
    const parsed = parseChordProText(text, fallbackTitle);

    if (!parsed.sections.length) {
      setPenStatus(
        `ChordPro-Datei „${file.name}“ enthielt keinen importierbaren Liedtext.`,
        true
      );
      return;
    }

    const preparedSections = parsed.sections.map((sec, idx) => {
      const chordBody = String(sec.chordBody ?? sec.body ?? "").trim();
      const plainBody = cleanPlainLyricsText(sec.body ?? chordBody);
      return {
        id: idx,
        label: normalizeProLabel(sec.label, idx),
        body: plainBody,
        chordBody,
        hidden: false,
      };
    });

    startEditingImportedSong(
      parsed.title,
      preparedSections,
      `„${parsed.title}“ aus ChordPro importiert (${preparedSections.length} Abschnitte). Prüfen und speichern.`
    );

    if (editingSong) {
      editingSong.chordLyrics = preparedSections
        .map((s) =>
          s.label && s.chordBody
            ? `${s.label}\n${s.chordBody}`
            : (s.chordBody || s.label || "").trim()
        )
        .filter(Boolean)
        .join("\n\n");
    }
  } catch (err) {
    console.warn("ChordPro-Import fehlgeschlagen:", err);
    setPenStatus("Fehler beim Lesen der ChordPro-Datei.", true);
  } finally {
    event.target.value = "";
  }
}