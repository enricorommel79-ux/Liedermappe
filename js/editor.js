/* ==========================================================================
   BEARBEITEN-ANSICHT (EDITOR, ABSCHNITTE & SPEICHERN)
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
  [penStatusEl, editorSaveStatusEl].forEach((el) => {
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("is-error", Boolean(message && isError));
    el.classList.toggle("hidden", !message);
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

  const lyrics = currentOrderIndices
    .map((idx) => syncSectionText(currentSections[idx], false))
    .filter((t) => t.length > 0)
    .join("\n\n");

  const hasAnyChords = currentOrderIndices.some((idx) =>
    songHasChords(currentSections[idx]?.chordBody || "")
  );

  const chordLyrics = hasAnyChords
    ? currentOrderIndices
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
    const joined = current.bodyLines.join("\n").trim();
    current.body = keepChords ? joined : cleanPlainLyricsText(joined);
    sections.push(current);
  }

  return sections.filter((s) => (s.label || s.body).length > 0);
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

    const chordBtn = createChipActionButton({
      className: "chip-chord-btn",
      title: "Akkorde umschalten",
      ariaLabel: `Akkorde für ${section.label || `Teil ${sectionIdx + 1}`} umschalten`,
      isActive: activeChordSectionIdx === sectionIdx,
      svgInner: '<path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />',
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

    const upBtn = createChipActionButton({
      className: "chip-move-btn",
      title: "Nach oben",
      ariaLabel: "Abschnitt nach oben",
      disabled: pos === 0,
      svgInner: '<path d="m18 15-6-6-6 6" />',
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
      svgInner: '<path d="m6 9 6 6 6-6" />',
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
      svgInner: '<path d="M12 5v14" /><path d="M5 12h14" />',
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
      svgInner: '<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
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
    actionsWrap.append(chordBtn, upBtn, downBtn, dupBtn, delBtn);

    chip.appendChild(selectBtn);
    chip.appendChild(actionsWrap);
    arrangementChipsEl.appendChild(chip);
  });

  renderSectionEditorPanel();
}

function createChipActionButton({ className, title, ariaLabel, svgInner, disabled = false, isActive = false, onClick }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `chip-action-btn ${className}`.trim();
  if (isActive) btn.classList.add("is-active");
  btn.disabled = disabled;
  if (title) btn.title = title;
  if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
  btn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      ${svgInner}
    </svg>
  `;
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
  if (arrangementChipsEl) arrangementChipsEl.innerHTML = "";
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
        body: JSON.stringify({ action: "delete", title: targetTitle }),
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

  const { lyrics: arrangedLyrics, chordLyrics: arrangedChordLyrics } = buildArrangedLyricsTexts();

  if (saveSheetOrderBtn) saveSheetOrderBtn.disabled = true;
  if (cancelSheetEditBtn) cancelSheetEditBtn.disabled = true;
  if (deleteSongBtn) deleteSongBtn.disabled = true;
  setPenStatus("In Sheet übertragen...");

  try {
    await Promise.all([
      fetch(activeWebappUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "save",
          title: editingSong.title,
          lyrics: arrangedLyrics,
          chordLyrics: arrangedChordLyrics,
        }),
      }),
      new Promise((resolve) => window.setTimeout(resolve, 400)),
    ]);

    editingSong.lyrics = arrangedLyrics;
    editingSong.chordLyrics = arrangedChordLyrics;
    editingSong.isNew = false;

    const existingSong = allSongs.find(
      (s) => s.title.toLowerCase() === editingSong.title.toLowerCase()
    );

    if (existingSong) {
      existingSong.lyrics = arrangedLyrics;
      existingSong.chordLyrics = arrangedChordLyrics;
    } else {
      allSongs.push({
        title: editingSong.title,
        lyrics: arrangedLyrics,
        chordLyrics: arrangedChordLyrics,
      });
      allSongs.sort((a, b) => a.title.localeCompare(b.title, "de", { sensitivity: "base" }));
      renderSongButtons(songSearchEl ? songSearchEl.value : "");
      renderSetlistView();
      populatePenSongSelect();
      updatePenPickerLabel(editingSong.title);
    }

    if (activeSong && activeSong.title.toLowerCase() === editingSong.title.toLowerCase()) {
      activeSong.lyrics = arrangedLyrics;
      activeSong.chordLyrics = arrangedChordLyrics;
      updateChordToolbarUi?.();
      renderHighlightedLyrics(getDisplayLyricsForSong(activeSong));
    }

    if (
      activeSetlistSong &&
      activeSetlistSong.title.toLowerCase() === editingSong.title.toLowerCase()
    ) {
      activeSetlistSong.lyrics = arrangedLyrics;
      activeSetlistSong.chordLyrics = arrangedChordLyrics;
      updateChordToolbarUi?.();
      renderHighlightedLyricsInto(setlistSongLyricsEl, getDisplayLyricsForSong(activeSetlistSong));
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