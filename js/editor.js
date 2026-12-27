/* ==========================================================================
   BEARBEITEN-ANSICHT (EDITOR, ABSCHNITTE, ARRANGEMENTS & SPEICHERN)
   ========================================================================== */
let arrangementModalEl = null;
let arrangementModalBackdropEl = null;
let arrangementModalCloseBtn = null;
let arrangementNameInputEl = null;
let saveArrangementPresetBtn = null;
let arrangementPresetsListEl = null;
let arrangementPresetsBtnEl = null;

async function preparePenForCurrentSheet() {
  const sheetId = getSavedSheetId();
  activeWebappUrl = await resolveScriptUrlForSheet(sheetId, true);

  const saved = getPenSessionForSheet(sheetId);
  penSession = null;
  isPenAuthenticated = false;
  resetPenEditorView("");

  if (saved && activeWebappUrl) {
    penSession = saved;
    isPenAuthenticated = true;
  }

  syncPenViewState();
}

async function handlePenLogin(event) {
  event.preventDefault();
  setPenLoginError("");

  const sheetId = getSavedSheetId();
  const username = String(penUsernameInputEl?.value || "").trim();
  const password = String(penPasswordInputEl?.value || "").trim();

  if (!sheetId) {
    setPenLoginError("Kein Google Sheet ausgewählt.");
    return;
  }
  if (!username || !password) {
    setPenLoginError("Bitte Benutzername und Passwort eingeben.");
    return;
  }

  activeWebappUrl = await resolveScriptUrlForSheet(sheetId, true);
  if (!activeWebappUrl) {
    setPenLoginError("Skript-Link konnte in 'Einstellungen' (B2) nicht geladen werden.");
    return;
  }

  const submitBtn = document.getElementById("pen-login-submit-btn");
  if (submitBtn) submitBtn.disabled = true;

  try {
    const res = await fetch(activeWebappUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "login", username, password }),
    });

    if (!res.ok) {
      setPenLoginError(`Serverfehler (${res.status}) bei der Anmeldung.`);
      return;
    }

    const rawText = await res.text();
    let result = null;
    try {
      result = JSON.parse(rawText);
    } catch (_) {
      setPenLoginError("Ungültige Skript-Antwort (Zugriff auf 'Jeder' & neue Version prüfen).");
      return;
    }

    if (!result || !result.ok) {
      setPenLoginError(result?.error || "Benutzername oder Passwort falsch.");
      return;
    }

    penSession = { username, password };
    isPenAuthenticated = true;
    savePenSessionForSheet(sheetId, penSession);
    if (penPasswordInputEl) penPasswordInputEl.value = "";
    setPenLoginError("");
    syncPenViewState();
  } catch (_) {
    setPenLoginError("Verbindung zum Skript fehlgeschlagen (CORS/Netzwerk prüfen).");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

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

const penStatusFadeTimers = new WeakMap();
const penStatusClearTimers = new WeakMap();

const PEN_STATUS_VISIBLE_MS = 3500;
const PEN_STATUS_FADE_MS = 360;

function clearPenStatusTimers(el) {
  if (!el) return;
  const fadeId = penStatusFadeTimers.get(el);
  if (fadeId) {
    window.clearTimeout(fadeId);
    penStatusFadeTimers.delete(el);
  }
  const clearId = penStatusClearTimers.get(el);
  if (clearId) {
    window.clearTimeout(clearId);
    penStatusClearTimers.delete(el);
  }
}

function ensurePenStatusStructure(el) {
  if (!el) return null;
  let inner = el.querySelector(":scope > .pen-status-inner");
  if (!inner) {
    inner = document.createElement("div");
    inner.className = "pen-status-inner";
    const label = document.createElement("span");
    label.className = "pen-status-label";
    inner.appendChild(label);
    el.innerHTML = "";
    el.appendChild(inner);
  }
  let label = inner.querySelector(":scope > .pen-status-label");
  if (!label) {
    label = document.createElement("span");
    label.className = "pen-status-label";
    inner.innerHTML = "";
    inner.appendChild(label);
  }
  return { inner, label };
}

function setPenStatus(message, isError = false, options = {}) {
  const autoHideMs =
    typeof options.autoHideMs === "number" ? options.autoHideMs : PEN_STATUS_VISIBLE_MS;

  [penStatusEl, editorSaveStatusEl].forEach((el) => {
    if (!el) return;
    clearPenStatusTimers(el);

    const parts = ensurePenStatusStructure(el);
    if (!parts) return;

    el.classList.remove("hidden", "is-progress-half", "is-progress-full", "is-progress-fade");

    if (!message) {
      el.classList.remove("is-open", "is-error", "is-visible");
      const clearId = window.setTimeout(() => {
        if (!el.classList.contains("is-open")) {
          parts.label.textContent = "";
        }
      }, PEN_STATUS_FADE_MS);
      penStatusClearTimers.set(el, clearId);
      return;
    }

    parts.label.textContent = message;
    el.classList.toggle("is-error", Boolean(isError));

    window.requestAnimationFrame(() => {
      el.classList.add("is-open", "is-visible");
    });

    if (autoHideMs > 0) {
      const fadeId = window.setTimeout(() => {
        el.classList.remove("is-open", "is-visible");
        el.classList.add("is-progress-fade");

        const clearId = window.setTimeout(() => {
          if (!el.classList.contains("is-open")) {
            parts.label.textContent = "";
            el.classList.remove("is-error", "is-progress-fade");
          }
        }, PEN_STATUS_FADE_MS);

        penStatusClearTimers.set(el, clearId);
      }, autoHideMs);

      penStatusFadeTimers.set(el, fadeId);
    }
  });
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
  if (isPenAuthenticated) {
    populatePenSongSelect();
  }
  renderSongButtons(songSearchEl ? songSearchEl.value : "");
  renderSetlistView();
  syncPenSongSelectCardVisibility();
}

function closeNewSongModal() {
  closeAnimatedModal(newSongModalEl, () => {
    newSongModalErrorEl?.classList.add("hidden");
    if (!editingSong) {
      isCreatingNewSong = false;
    }
    syncPenSongSelectCardVisibility();
  });
}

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
  openAnimatedModal(newSongModalEl);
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
  const normalized = normalizeSearchText(filterQuery);
  const filtered = getFilteredAndRankedSongs(filterQuery);

  penSongModalListEl.innerHTML = "";

  if (filtered.length === 0) {
    const emptyEl = document.createElement("p");
    emptyEl.className = "song-picker-empty";
    emptyEl.textContent = normalized ? "Kein passendes Lied gefunden." : "Keine Lieder vorhanden.";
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
  if (penSongModalSearchEl) penSongModalSearchEl.value = "";
  renderPenSongModalList("");
  openAnimatedModal(penSongModalEl);
  window.setTimeout(() => {
    penSongModalSearchEl?.focus();
  }, 30);
}

function closePenSongModal() {
  closeAnimatedModal(penSongModalEl);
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

function syncSectionText(section, useChords = false) {
  if (!section) return "";
  const heading = (section.label || "").trim();
  const rawBody = useChords
    ? (section.chordBody ?? section.body ?? "")
    : cleanPlainLyricsText(section.body ?? section.chordBody ?? "");
  const body = String(rawBody).trim();
  if (heading && body) return `${heading}\n${body}`;
  return heading || body;
}

function buildArrangedLyricsTexts() {
  if (!currentSections.length || !currentOrderIndices.length) {
    const fallbackPlain = cleanPlainLyricsText(editingSong?.lyrics || "");
    const fallbackChords = String(editingSong?.chordLyrics || "").trim();
    return {
      lyrics: fallbackPlain,
      chordLyrics: fallbackChords,
    };
  }

  const visibleIndices = currentOrderIndices.filter((idx) => !currentSections[idx]?.hidden);

  const lyrics = visibleIndices
    .map((idx) => syncSectionText(currentSections[idx], false))
    .filter((t) => t.length > 0)
    .join("\n\n");

  const hasAnyChords = visibleIndices.some((idx) =>
    songHasChords(currentSections[idx]?.chordBody || "")
  );

  const chordLyrics = hasAnyChords
    ? visibleIndices
        .map((idx) => syncSectionText(currentSections[idx], true))
        .filter((t) => t.length > 0)
        .join("\n\n")
    : "";

  return { lyrics, chordLyrics };
}

function parseSongSections(lyricsText, chordLyricsText = "") {
  const plainSections = parseRawSections(lyricsText, false);
  const chordSections = chordLyricsText ? parseRawSections(chordLyricsText, true) : [];

  return plainSections.map((sec, idx) => {
    const matchingChord = chordSections[idx];
    const chordBody = matchingChord
      ? matchingChord.body
      : (songHasChords(sec.body) ? sec.body : "");
    const cleanBody = cleanPlainLyricsText(sec.body);

    return {
      id: idx,
      label: sec.label,
      body: cleanBody,
      chordBody,
      hidden: false,
    };
  });
}

function parseRawSections(rawText, keepChords) {
  const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
  const sections = [];
  let current = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const nextLine = (lines[i + 1] || "").trim();
    const prevLine = (lines[i - 1] || "").trim();

    if (isRecognizedSectionHeading(line, prevLine, nextLine, i === 0)) {
      if (current) {
        const joined = current.bodyLines.join("\n").trim();
        current.body = keepChords ? joined : cleanPlainLyricsText(joined);
        sections.push(current);
      }
      current = {
        id: sections.length,
        label: normalizeProLabel(trimmed.replace(/[:\-–—]+$/, "").trim(), sections.length),
        bodyLines: [],
        body: "",
        hidden: false,
      };
    } else if (current) {
      current.bodyLines.push(line);
    } else if (trimmed.length > 0) {
      current = {
        id: sections.length,
        label: `Teil ${sections.length + 1}`,
        bodyLines: [line],
        body: "",
        hidden: false,
      };
    }
  }

  if (current) {
    const joined = current.bodyLines.join("\n").trim();
    current.body = keepChords ? joined : cleanPlainLyricsText(joined);
    sections.push(current);
  }

  return sections.filter((s) => (s.label || s.body).length > 0);
}

function renderSectionEditorPanel() {
  if (!sectionEditorPanelEl || !sectionLabelInputEl || !sectionBodyTextareaEl) return;

  const section = currentSections[selectedSectionIdx];
  if (!editingSong || !section) {
    sectionEditorPanelEl.classList.add("hidden");
    sectionBodyGroupEl?.classList.remove("hidden");
    sectionChordPanelEl?.classList.add("hidden");
    sectionLabelInputEl.value = "";
    sectionBodyTextareaEl.value = "";
    if (sectionChordTextareaEl) sectionChordTextareaEl.value = "";
    activeChordSectionIdx = null;
    return;
  }

  sectionEditorPanelEl.classList.remove("hidden");
  if (sectionLabelInputEl.value !== section.label) {
    sectionLabelInputEl.value = section.label;
  }
  if (sectionBodyTextareaEl.value !== section.body) {
    sectionBodyTextareaEl.value = section.body;
  }

  const showChordForCurrent = activeChordSectionIdx === selectedSectionIdx;
  sectionBodyGroupEl?.classList.toggle("hidden", showChordForCurrent);
  sectionChordPanelEl?.classList.toggle("hidden", !showChordForCurrent);

  if (sectionChordTextareaEl) {
    const chordSource =
      section.chordBody && section.chordBody.trim() !== ""
        ? section.chordBody
        : section.body || "";
    if (showChordForCurrent && sectionChordTextareaEl.value !== chordSource) {
      sectionChordTextareaEl.value = chordSource;
    }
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

    const isHidden = Boolean(section.hidden);

    const chip = document.createElement("div");
    chip.className = "arrangement-chip";
    chip.classList.toggle("is-selected", sectionIdx === selectedSectionIdx);
    chip.classList.toggle("is-section-hidden", isHidden);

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

    const chordBtn = createChipActionButton({
      className: "chip-chord-btn",
      title: "Akkorde umschalten",
      ariaLabel: `Akkorde für ${section.label || `Teil ${sectionIdx + 1}`} umschalten`,
      isActive: activeChordSectionIdx === sectionIdx,
      iconName: "note",
      onClick: (e) => {
        e.stopPropagation();
        selectedSectionIdx = sectionIdx;
        activeChordSectionIdx = activeChordSectionIdx === sectionIdx ? null : sectionIdx;

        const targetSection = currentSections[sectionIdx];
        if (activeChordSectionIdx === sectionIdx && targetSection) {
          if (!targetSection.chordBody || targetSection.chordBody.trim() === "") {
            targetSection.chordBody = targetSection.body || "";
          }
        }

        renderArrangementChips();
        renderSectionEditorPanel();
        if (activeChordSectionIdx === sectionIdx) {
          sectionChordTextareaEl?.focus();
        } else {
          sectionBodyTextareaEl?.focus();
        }
      },
    });

    const visibilityBtn = createChipActionButton({
      className: "chip-visibility-btn",
      title: isHidden ? "Abschnitt einblenden" : "Abschnitt ausblenden",
      ariaLabel: `${section.label || `Teil ${sectionIdx + 1}`} ${isHidden ? "einblenden" : "ausblenden"}`,
      isActive: isHidden,
      iconName: isHidden ? "eyeOff" : "eye",
      onClick: (e) => {
        e.stopPropagation();
        section.hidden = !section.hidden;
        if (section.hidden && activeChordSectionIdx === sectionIdx) {
          activeChordSectionIdx = null;
        }
        renderArrangementChips();
        renderSectionEditorPanel();
      },
    });

    const upBtn = createChipActionButton({
      className: "chip-move-btn",
      title: "Nach oben",
      ariaLabel: "Abschnitt nach oben",
      disabled: pos === 0,
      iconName: "chevronUp",
      onClick: () => {
        if (pos === 0) return;
        const next = currentOrderIndices.slice();
        [next[pos - 1], next[pos]] = [next[pos], next[pos - 1]];
        currentOrderIndices = next;
        renderArrangementChips();
      },
    });

    const downBtn = createChipActionButton({
      className: "chip-move-btn",
      title: "Nach unten",
      ariaLabel: "Abschnitt nach unten",
      disabled: pos === currentOrderIndices.length - 1,
      iconName: "chevronDown",
      onClick: () => {
        if (pos >= currentOrderIndices.length - 1) return;
        const next = currentOrderIndices.slice();
        [next[pos], next[pos + 1]] = [next[pos + 1], next[pos]];
        currentOrderIndices = next;
        renderArrangementChips();
      },
    });

    const dupBtn = createChipActionButton({
      className: "chip-dup-btn",
      title: "Abschnitt wiederholen",
      ariaLabel: "Abschnitt wiederholen",
      iconName: "plus",
      onClick: () => {
        const next = currentOrderIndices.slice();
        next.splice(pos + 1, 0, sectionIdx);
        currentOrderIndices = next;
        renderArrangementChips();
      },
    });

    const delBtn = createChipActionButton({
      className: "chip-remove-btn",
      title: "Abschnitt entfernen",
      ariaLabel: "Abschnitt entfernen",
      disabled: currentOrderIndices.length <= 1,
      iconName: "close",
      onClick: () => {
        if (currentOrderIndices.length <= 1) return;
        currentOrderIndices = currentOrderIndices.filter((_, i) => i !== pos);
        if (!currentOrderIndices.includes(selectedSectionIdx)) {
          selectedSectionIdx = currentOrderIndices[0];
        }
        if (activeChordSectionIdx === sectionIdx) {
          activeChordSectionIdx = null;
        }
        renderArrangementChips();
        renderSectionEditorPanel();
      },
    });

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "chip-actions";
    actionsWrap.append(chordBtn, visibilityBtn, upBtn, downBtn, dupBtn, delBtn);

    chip.appendChild(selectBtn);
    chip.appendChild(actionsWrap);
    arrangementChipsEl.appendChild(chip);
  });

  renderSectionEditorPanel();
}

function createChipActionButton({ className, title, ariaLabel, iconName, disabled = false, isActive = false, onClick }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `chip-action-btn ${className}`.trim();
  if (isActive) btn.classList.add("is-active");
  btn.disabled = disabled;
  if (title) btn.title = title;
  if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
  btn.innerHTML = getSvgIcon(iconName);
  btn.addEventListener("click", onClick);
  return btn;
}

function handleAddNewSection() {
  if (!editingSong) return;

  const newIdx = currentSections.length;
  const nextNumber = newIdx + 1;
  currentSections.push({
    id: newIdx,
    label: `Teil ${nextNumber}`,
    body: "",
    chordBody: "",
    hidden: false,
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
    editingSongTags = [];
    renderEditingSongTagsChips();
    currentSections = [];
    currentOrderIndices = [];
    selectedSectionIdx = 0;
    renderArrangementChips();
    return;
  }

  editingSongTags = normalizeTagList(song.tags || []);
  renderEditingSongTagsChips();

  currentSections = parseSongSections(song.lyrics, song.chordLyrics);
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

  editingSong = { title, lyrics: "", chordLyrics: "", tags: [], arrangements: [], isNew: true };
  editingSongTags = [];
  renderEditingSongTagsChips();

  currentSections = [
    { id: 0, label: "Vers 1", body: "", chordBody: "", hidden: false },
    { id: 1, label: "Chorus", body: "", chordBody: "", hidden: false },
  ];
  currentOrderIndices = [0, 1];
  selectedSectionIdx = 0;
  setPenStatus(`Neues Lied „${title}“ vorbereitet. Abschnitte anpassen und speichern.`);
  syncPenSongSelectCardVisibility();
  renderArrangementChips();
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
  if (arrangementChipsEl) arrangementChipsEl.innerHTML = "";
  setPenStatus(statusMessage);
  syncPenSongSelectCardVisibility();
}

async function handleDeleteCurrentSong() {
  if (!editingSong) {
    setPenStatus("Bitte zuerst ein Lied auswählen.", true);
    return;
  }

  const sheetId = getSavedSheetId();
  const targetTitle = editingSong.title;
  const wasNew = Boolean(editingSong.isNew);

  if (!wasNew && isPenAuthenticated && penSession?.username && penSession?.password) {
    activeWebappUrl = await resolveScriptUrlForSheet(sheetId, true);
    if (!activeWebappUrl) {
      setPenStatus("Skript-Link konnte in 'Einstellungen' (B2) nicht geladen werden.", true);
      return;
    }

    try {
      const res = await fetch(activeWebappUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "delete",
          username: penSession.username,
          password: penSession.password,
          title: targetTitle,
        }),
      });
      if (res.ok) {
        const result = await res.json().catch(() => null);
        if (result && result.ok === false) {
          setPenStatus(result.error || "Löschen im Sheet abgelehnt.", true);
          return;
        }
      }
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
  const sheetId = getSavedSheetId();
  activeWebappUrl = await resolveScriptUrlForSheet(sheetId, true);

  if (!isPenAuthenticated || !penSession?.username || !penSession?.password || !activeWebappUrl) {
    isPenAuthenticated = false;
    penSession = null;
    if (sheetId) savePenSessionForSheet?.(sheetId, null);
    syncPenViewState();
    setPenLoginError(
      !activeWebappUrl
        ? "Skript-Link konnte in 'Einstellungen' (B2) nicht geladen werden."
        : "Bitte zuerst mit Benutzername und Passwort anmelden."
    );
    return;
  }

  if (!editingSong) {
    setPenStatus("Bitte zuerst ein Lied auswählen.", true);
    return;
  }

  const { lyrics: arrangedLyrics, chordLyrics: arrangedChordLyrics } = buildArrangedLyricsTexts();
  const savedTags = normalizeTagList(editingSongTags);
  const savedArrangements = getCurrentSongArrangements();

  const setSaveProgressBar = (state, message) => {
    if (!editorSaveStatusEl) return;
    clearPenStatusTimers(editorSaveStatusEl);

    const parts = ensurePenStatusStructure(editorSaveStatusEl);
    if (!parts) return;

    editorSaveStatusEl.classList.remove(
      "hidden",
      "is-error",
      "is-progress-half",
      "is-progress-full",
      "is-progress-fade"
    );
    parts.label.textContent = message;

    if (state === "half") {
      editorSaveStatusEl.classList.add("is-progress-half");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          editorSaveStatusEl.classList.add("is-open", "is-visible");
        });
      });
    } else if (state === "full") {
      editorSaveStatusEl.classList.add("is-progress-full", "is-open", "is-visible");
    } else if (state === "fade") {
      editorSaveStatusEl.classList.add("is-progress-full", "is-progress-fade");
      editorSaveStatusEl.classList.remove("is-open", "is-visible");
    }
  };

  if (saveSheetOrderBtn) saveSheetOrderBtn.disabled = true;
  if (cancelSheetEditBtn) cancelSheetEditBtn.disabled = true;
  if (deleteSongBtn) deleteSongBtn.disabled = true;

  setSaveProgressBar("half", "In Sheet übertragen...");
  let saveSucceeded = false;

  try {
    const [res] = await Promise.all([
      fetch(activeWebappUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "save",
          username: penSession.username,
          password: penSession.password,
          title: editingSong.title,
          lyrics: arrangedLyrics,
          chordLyrics: arrangedChordLyrics,
          tags: savedTags,
          arrangements: savedArrangements,
        }),
      }),
      new Promise((resolve) => window.setTimeout(resolve, 400)),
    ]);

    if (!res.ok) {
      throw new Error(`Serverfehler (${res.status}) beim Speichern.`);
    }

    const result = await res.json().catch(() => null);
    if (result && result.ok === false) {
      throw new Error(result.error || "Speichern im Sheet abgelehnt.");
    }

    const targetLower = editingSong.title.toLowerCase();

    editingSong.lyrics = arrangedLyrics;
    editingSong.chordLyrics = arrangedChordLyrics;
    editingSong.tags = savedTags.slice();
    editingSong.arrangements = savedArrangements.slice();
    editingSong.isNew = false;

    const existingSong = allSongs.find((s) => s.title.toLowerCase() === targetLower);
    if (existingSong) {
      existingSong.lyrics = arrangedLyrics;
      existingSong.chordLyrics = arrangedChordLyrics;
      existingSong.tags = savedTags.slice();
      existingSong.arrangements = savedArrangements.slice();
    } else {
      allSongs.push({
        title: editingSong.title,
        lyrics: arrangedLyrics,
        chordLyrics: arrangedChordLyrics,
        tags: savedTags.slice(),
        arrangements: savedArrangements.slice(),
      });
      allSongs.sort((a, b) => a.title.localeCompare(b.title, "de", { sensitivity: "base" }));
      renderSongButtons(songSearchEl ? songSearchEl.value : "");
      renderSetlistView();
      populatePenSongSelect();
      updatePenPickerLabel(editingSong.title);
    }

    renderTagFilterPopover?.();

    if (activeSong && activeSong.title.toLowerCase() === targetLower) {
      activeSong.lyrics = arrangedLyrics;
      activeSong.chordLyrics = arrangedChordLyrics;
      activeSong.tags = savedTags.slice();
      activeSong.arrangements = savedArrangements.slice();
      updateChordToolbarUi?.();
      renderHighlightedLyrics(getDisplayLyricsForSong(activeSong));
    }

    if (activeSetlistSong && activeSetlistSong.title.toLowerCase() === targetLower) {
      activeSetlistSong.lyrics = arrangedLyrics;
      activeSetlistSong.chordLyrics = arrangedChordLyrics;
      activeSetlistSong.tags = savedTags.slice();
      activeSetlistSong.arrangements = savedArrangements.slice();
      updateChordToolbarUi?.();
      renderHighlightedLyricsInto(setlistSongLyricsEl, getDisplayLyricsForSong(activeSetlistSong));
    }

    isCreatingNewSong = false;
    closeNewSongModal();
    renderArrangementChips();

    saveSucceeded = true;
    setSaveProgressBar("full", "Gespeichert! Alle Nutzer sehen nun die neue Version.");

    const fadeId = window.setTimeout(() => {
      setSaveProgressBar("fade", "Gespeichert! Alle Nutzer sehen nun die neue Version.");
      const clearId = window.setTimeout(() => {
        setPenStatus("");
        if (saveSheetOrderBtn) saveSheetOrderBtn.disabled = false;
        if (cancelSheetEditBtn) cancelSheetEditBtn.disabled = false;
        if (deleteSongBtn) deleteSongBtn.disabled = false;
      }, PEN_STATUS_FADE_MS);
      penStatusClearTimers.set(editorSaveStatusEl, clearId);
    }, 1000);
    penStatusFadeTimers.set(editorSaveStatusEl, fadeId);
  } catch (err) {
    setPenStatus(err.message || "Fehler beim Speichern im Sheet.", true);
  } finally {
    if (!saveSucceeded) {
      if (saveSheetOrderBtn) saveSheetOrderBtn.disabled = false;
      if (cancelSheetEditBtn) cancelSheetEditBtn.disabled = false;
      if (deleteSongBtn) deleteSongBtn.disabled = false;
    }
  }
}

/* ==========================================================================
   ARRANGEMENT-PRESETS (SPALTE E + LOCALSTORAGE-CACHE)
   ========================================================================== */
function getSongArrangementKey(title) {
  const sheetId = getSavedSheetId() || "default";
  return `${sheetId}::${String(title || "").trim().toLowerCase()}`;
}

function loadArrangementsMap() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_ARRANGEMENTS) || "{}") || {};
  } catch (_) {
    return {};
  }
}

function saveArrangementsMap(map) {
  try {
    localStorage.setItem(STORAGE_KEY_ARRANGEMENTS, JSON.stringify(map));
  } catch (_) {}
}

function getCurrentSongArrangements() {
  if (Array.isArray(editingSong?.arrangements) && editingSong.arrangements.length > 0) {
    return editingSong.arrangements.slice();
  }
  const key = getSongArrangementKey(editingSong?.title || "");
  const map = loadArrangementsMap();
  return Array.isArray(map[key]) ? map[key].slice() : [];
}

function setCurrentSongArrangements(presets) {
  const cleanList = Array.isArray(presets) ? presets.slice() : [];
  if (editingSong) {
    editingSong.arrangements = cleanList;
  }
  const key = getSongArrangementKey(editingSong?.title || "");
  const map = loadArrangementsMap();
  map[key] = cleanList;
  saveArrangementsMap(map);
}

function captureCurrentArrangementSnapshot() {
  return {
    order: currentOrderIndices.slice(),
    labels: currentOrderIndices.map((idx) => currentSections[idx]?.label || ""),
    hiddenBySectionId: Object.fromEntries(
      currentSections.map((sec, idx) => [String(sec.id ?? idx), Boolean(sec.hidden)])
    ),
  };
}

function applyArrangementSnapshot(preset) {
  if (!preset || !currentSections.length) return;

  const hiddenMap = preset.hiddenBySectionId || {};
  currentSections.forEach((sec, idx) => {
    const key = String(sec.id ?? idx);
    if (Object.prototype.hasOwnProperty.call(hiddenMap, key)) {
      sec.hidden = Boolean(hiddenMap[key]);
    }
  });

  let nextOrder = (Array.isArray(preset.order) ? preset.order : []).filter(
    (idx) => typeof idx === "number" && idx >= 0 && idx < currentSections.length
  );

  if (!nextOrder.length && Array.isArray(preset.labels) && preset.labels.length) {
    nextOrder = preset.labels
      .map((lbl) =>
        currentSections.findIndex(
          (s) => String(s.label || "").trim().toLowerCase() === String(lbl || "").trim().toLowerCase()
        )
      )
      .filter((idx) => idx >= 0);
  }

  currentOrderIndices = nextOrder.length ? nextOrder : currentSections.map((_, idx) => idx);
  selectedSectionIdx = currentOrderIndices[0] ?? 0;
  activeChordSectionIdx = null;

  renderArrangementChips();
  renderSectionEditorPanel();
}

function renderArrangementPresetsList() {
  if (!arrangementPresetsListEl || !editingSong) return;

  const presets = getCurrentSongArrangements();
  arrangementPresetsListEl.innerHTML = "";

  if (!presets.length) {
    const empty = document.createElement("p");
    empty.className = "song-picker-empty";
    empty.textContent = "Noch keine Abläufe für dieses Lied gespeichert.";
    arrangementPresetsListEl.appendChild(empty);
    return;
  }

  presets.forEach((preset, idx) => {
    const row = document.createElement("div");
    row.className = "song-row";

    const applyBtn = document.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "song-picker-item";
    applyBtn.textContent = preset.name;
    applyBtn.addEventListener("click", () => {
      applyArrangementSnapshot(preset);
      closeArrangementModal();
      setPenStatus(`Ablauf „${preset.name}“ geladen.`);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "setlist-remove-btn";
    delBtn.setAttribute("aria-label", `Ablauf ${preset.name} löschen`);
    delBtn.innerHTML = getSvgIcon("close");
    delBtn.addEventListener("click", () => {
      const nextList = getCurrentSongArrangements();
      nextList.splice(idx, 1);
      setCurrentSongArrangements(nextList);
      renderArrangementPresetsList();
    });

    row.append(applyBtn, delBtn);
    arrangementPresetsListEl.appendChild(row);
  });
}

function openArrangementModal() {
  if (!editingSong || !arrangementModalEl) return;
  if (arrangementNameInputEl) arrangementNameInputEl.value = "";
  renderArrangementPresetsList();
  openAnimatedModal(arrangementModalEl);
  window.setTimeout(() => arrangementNameInputEl?.focus(), 30);
}

function closeArrangementModal() {
  closeAnimatedModal(arrangementModalEl);
}

function handleSaveArrangementPreset() {
  if (!editingSong || !currentSections.length) return;
  const name = String(arrangementNameInputEl?.value || "").trim();
  if (!name) {
    arrangementNameInputEl?.focus();
    return;
  }

  const list = getCurrentSongArrangements();
  const snapshot = { name, ...captureCurrentArrangementSnapshot() };

  const existingIdx = list.findIndex((p) => p.name.toLowerCase() === name.toLowerCase());
  if (existingIdx >= 0) list[existingIdx] = snapshot;
  else list.push(snapshot);

  setCurrentSongArrangements(list);

  if (arrangementNameInputEl) arrangementNameInputEl.value = "";
  renderArrangementPresetsList();
  setPenStatus(`Ablauf „${name}“ vorgemerkt – mit „Speichern“ ins Sheet schreiben.`);
}

function initArrangementPresetsUi() {
  arrangementPresetsBtnEl = document.getElementById("arrangement-presets-btn");
  arrangementModalEl = document.getElementById("arrangement-modal");
  arrangementModalBackdropEl = document.getElementById("arrangement-modal-backdrop");
  arrangementModalCloseBtn = document.getElementById("arrangement-modal-close");
  arrangementNameInputEl = document.getElementById("arrangement-name-input");
  saveArrangementPresetBtn = document.getElementById("save-arrangement-preset-btn");
  arrangementPresetsListEl = document.getElementById("arrangement-presets-list");

  arrangementPresetsBtnEl?.addEventListener("click", openArrangementModal);
  arrangementModalBackdropEl?.addEventListener("click", closeArrangementModal);
  arrangementModalCloseBtn?.addEventListener("click", closeArrangementModal);
  saveArrangementPresetBtn?.addEventListener("click", handleSaveArrangementPreset);
  arrangementNameInputEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSaveArrangementPreset();
    }
  });
}

initArrangementPresetsUi();

/* ==========================================================================
   TAGS-VERWALTUNG
   ========================================================================== */
function normalizeTagList(tags) {
  const seen = new Set();
  const out = [];
  (Array.isArray(tags) ? tags : []).forEach((raw) => {
    const clean = String(raw || "").trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  });
  return out;
}

function renderEditingSongTagsChips() {
  if (!editingSongTagsChipsEl) return;
  editingSongTagsChipsEl.innerHTML = "";

  if (!editingSongTags.length) {
    const empty = document.createElement("span");
    empty.className = "field-hint";
    empty.textContent = "Keine Tags zugewiesen.";
    editingSongTagsChipsEl.appendChild(empty);
    return;
  }

  editingSongTags.forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "tag-chip-btn is-selected";
    chip.textContent = tag;
    editingSongTagsChipsEl.appendChild(chip);
  });
}

function renderSongTagsModalList() {
  if (!songTagsModalListEl) return;
  const available = getAllAvailableTags(allSongs);
  const combined = normalizeTagList([...available, ...Array.from(draftSongTags)]);
  songTagsModalListEl.innerHTML = "";

  if (!combined.length) {
    const empty = document.createElement("span");
    empty.className = "field-hint";
    empty.textContent = "Noch keine Tags vorhanden – erstelle oben den ersten Tag.";
    songTagsModalListEl.appendChild(empty);
    return;
  }

  combined.forEach((tag) => {
    const key = tag.toLowerCase();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tag-chip-btn";
    btn.textContent = tag;
    btn.classList.toggle("is-selected", draftSongTags.has(key));
    btn.addEventListener("click", () => {
      if (draftSongTags.has(key)) draftSongTags.delete(key);
      else draftSongTags.add(key);
      renderSongTagsModalList();
    });
    songTagsModalListEl.appendChild(btn);
  });
}

function openSongTagsModal() {
  if (!editingSong || !songTagsModalEl) return;
  draftSongTags = new Set(editingSongTags.map((t) => t.toLowerCase()));
  if (newSongTagInputEl) newSongTagInputEl.value = "";
  renderSongTagsModalList();
  openAnimatedModal(songTagsModalEl);
  window.setTimeout(() => newSongTagInputEl?.focus(), 30);
}

function closeSongTagsModal() {
  closeAnimatedModal(songTagsModalEl);
}

function addNewTagToDraft() {
  const raw = String(newSongTagInputEl?.value || "");
  const parts = parseSongTags(raw);
  if (!parts.length) return;
  parts.forEach((tag) => draftSongTags.add(tag.toLowerCase()));
  editingSongTags = normalizeTagList([...editingSongTags, ...parts]);
  if (newSongTagInputEl) newSongTagInputEl.value = "";
  renderSongTagsModalList();
}

function applySongTagsFromModal() {
  const available = getAllAvailableTags(allSongs);
  const labelByKey = new Map();
  normalizeTagList([...available, ...editingSongTags]).forEach((t) => {
    labelByKey.set(t.toLowerCase(), t);
  });

  editingSongTags = Array.from(draftSongTags)
    .map((key) => labelByKey.get(key) || key)
    .sort((a, b) => a.localeCompare(b, "de", { sensitivity: "base" }));

  renderEditingSongTagsChips();
  closeSongTagsModal();
}