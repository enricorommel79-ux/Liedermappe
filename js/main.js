/* ==========================================================================
   MASTER-DATEI: EVENT-LISTENER, AUTO-SYNC & APP-START
   ========================================================================== */
// Navigation & Liederliste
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

tagFilterBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  openTagFilterModal();
  tagFilterBtn.setAttribute("aria-expanded", "true");
});

tagFilterModalCloseBtn?.addEventListener("click", () => {
  closeTagFilterModal();
  tagFilterBtn?.setAttribute("aria-expanded", "false");
});

tagFilterModalBackdropEl?.addEventListener("click", () => {
  closeTagFilterModal();
  tagFilterBtn?.setAttribute("aria-expanded", "false");
});

tagFilterClearBtn?.addEventListener("click", () => {
  selectedTags.clear();
  renderTagFilterPopover();
  renderSongButtons(songSearchEl ? songSearchEl.value : "");
});

songSearchEl?.addEventListener("input", (e) => renderSongButtons(e.target.value));
backBtn?.addEventListener("click", closeMobileSong);
setlistBackBtn?.addEventListener("click", closeMobileSetlistSong);
shareSongBtn?.addEventListener("click", () => shareSongText(activeSong));
setlistShareSongBtn?.addEventListener("click", () => shareSongText(activeSetlistSong));
reloadBtn?.addEventListener("click", () => loadSongs(false, true));



// Einstellungen & Farben
saveSheetIdBtn?.addEventListener("click", handleSaveSheetId);
sheetIdInputEl?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    handleSaveSheetId();
  }
});

toggleAllSectionHlBtn?.addEventListener("click", () => {
  sectionColorState.enabled = !sectionColorState.enabled;
  saveSectionColorState();
  renderSectionColorsSettings();
  refreshLiveHighlights();
});

sectionColorModalBackdropEl?.addEventListener("click", closeSectionColorModal);
sectionColorModalCloseBtn?.addEventListener("click", closeSectionColorModal);

// Bearbeiten: Login, Auswahl & Modals
copyAppsScriptBtn?.addEventListener("click", async () => {
  try {
    const ok = await copyTextToClipboard(APPS_SCRIPT_CODE);
    showCopyFeedback(ok ? "Kopiert!" : "Kopieren fehlgeschlagen", !ok);
  } catch (_) {
    showCopyFeedback("Kopieren fehlgeschlagen", true);
  }
});

penLoginFormEl?.addEventListener("submit", handlePenLogin);
penLogoutBtn?.addEventListener("click", () => {
  const sheetId = getSavedSheetId();
  penSession = null;
  isPenAuthenticated = false;
  savePenSessionForSheet(sheetId, null);
  if (penUsernameInputEl) penUsernameInputEl.value = "";
  if (penPasswordInputEl) penPasswordInputEl.value = "";
  setPenLoginError("");
  resetPenEditorView("");
  syncPenViewState();
});

penSongPickerBtn?.addEventListener("click", openPenSongModal);
penSongModalBackdropEl?.addEventListener("click", closePenSongModal);
penSongModalCloseBtn?.addEventListener("click", closePenSongModal);
penSongModalSearchEl?.addEventListener("input", (e) => renderPenSongModalList(e.target.value));

newSongBtn?.addEventListener("click", openNewSongMode);
createSongDraftBtn?.addEventListener("click", createNewSongDraft);
newSongModalCloseBtn?.addEventListener("click", closeNewSongModal);
newSongModalBackdropEl?.addEventListener("click", closeNewSongModal);

// Import-Modals
importSongBtn?.addEventListener("click", openImportSourceModal);
importSourceModalBackdropEl?.addEventListener("click", closeImportSourceModal);
importSourceModalCloseBtn?.addEventListener("click", closeImportSourceModal);

importPropresenterBtn?.addEventListener("click", () => {
  closeImportSourceModal();
  propresenterFileInputEl?.click();
});
propresenterFileInputEl?.addEventListener("change", handlePropresenterFileSelected);

importTextBtn?.addEventListener("click", () => {
  closeImportSourceModal();
  openTextImportModal();
});
textImportModalCloseBtn?.addEventListener("click", closeTextImportModal);
textImportModalBackdropEl?.addEventListener("click", closeTextImportModal);
analyzeImportTextBtn?.addEventListener("click", handleAnalyzeImportText);

importOpenLpBtn?.addEventListener("click", () => {
  closeImportSourceModal();
  openlpFileInputEl?.click();
});
openlpFileInputEl?.addEventListener("change", handleOpenLpFileSelected);

const importChordProBtn = document.getElementById("import-chordpro-btn");
const importChordProFileInputEl = document.getElementById("import-chordpro-file-input");

importChordProBtn?.addEventListener("click", () => {
  closeImportSourceModal();
  importChordProFileInputEl?.click();
});
importChordProFileInputEl?.addEventListener("change", handleChordProFileSelected);

// Abschnitts-Editor & Speichern
sectionLabelInputEl?.addEventListener("input", (e) => {
  const section = currentSections[selectedSectionIdx];
  if (!section) return;
  section.label = e.target.value;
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

sectionBodyTextareaEl?.addEventListener("input", (e) => {
  const section = currentSections[selectedSectionIdx];
  if (!section) return;
  section.body = e.target.value;
});


sectionChordTextareaEl?.addEventListener("input", (e) => {
  const section = currentSections[selectedSectionIdx];
  if (!section) return;
  section.chordBody = e.target.value;
});

addSectionBtn?.addEventListener("click", handleAddNewSection);

resetArrangementBtn?.addEventListener("click", () => {
  if (!editingSong) return;
  if (editingSong.isNew) {
    createNewSongDraft();
    return;
  }
  currentSections = parseSongSections(editingSong.lyrics, editingSong.chordLyrics);
  currentOrderIndices = currentSections.map((_, idx) => idx);
  selectedSectionIdx = currentOrderIndices[0] ?? 0;
  renderArrangementChips();
  setPenStatus("Auf aktuelle Sheet-Reihenfolge zurückgesetzt.");
});

// Hold-to-Confirm für den Löschen-Button
const DELETE_HOLD_MS = 1200;
let deleteHoldTimerId = null;

function cancelDeleteHold() {
  if (deleteHoldTimerId) {
    window.clearTimeout(deleteHoldTimerId);
    deleteHoldTimerId = null;
  }
  deleteSongBtn?.classList.remove("is-holding");
}

function startDeleteHold(e) {
  if (!deleteSongBtn || deleteSongBtn.disabled || !editingSong) return;
  if (e.type === "pointerdown" && e.button !== 0) return;

  cancelDeleteHold();
  deleteSongBtn.classList.add("is-holding");

  deleteHoldTimerId = window.setTimeout(() => {
    deleteHoldTimerId = null;
    deleteSongBtn.classList.remove("is-holding");
    handleDeleteCurrentSong();
  }, DELETE_HOLD_MS);
}

deleteSongBtn?.addEventListener("pointerdown", startDeleteHold);
deleteSongBtn?.addEventListener("pointerup", cancelDeleteHold);
deleteSongBtn?.addEventListener("pointerleave", cancelDeleteHold);
deleteSongBtn?.addEventListener("pointercancel", cancelDeleteHold);
deleteSongBtn?.addEventListener("contextmenu", (e) => e.preventDefault());

cancelSheetEditBtn?.addEventListener("click", () => resetPenEditorView(""));
saveSheetOrderBtn?.addEventListener("click", handleSaveOrderToSheet);

// Tags-Popup (Bearbeiten-Ansicht)
editSongTagsBtn?.addEventListener("click", () => {
  if (!editingSong) return;
  openSongTagsModal();
});

songTagsModalCloseBtn?.addEventListener("click", closeSongTagsModal);
songTagsModalBackdropEl?.addEventListener("click", closeSongTagsModal);
addSongTagBtn?.addEventListener("click", addNewTagToDraft);
applySongTagsBtn?.addEventListener("click", applySongTagsFromModal);

newSongTagInputEl?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addNewTagToDraft();
  }
});

// Escape schließt offene Popups
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (sectionColorModalEl && !sectionColorModalEl.classList.contains("hidden")) {
    closeSectionColorModal();
  } else if (textImportModalEl && !textImportModalEl.classList.contains("hidden")) {
    closeTextImportModal();
  } else if (importSourceModalEl && !importSourceModalEl.classList.contains("hidden")) {
    closeImportSourceModal();
  } else if (newSongModalEl && !newSongModalEl.classList.contains("hidden")) {
    closeNewSongModal();
  } else if (penSongModalEl && !penSongModalEl.classList.contains("hidden")) {
    closePenSongModal();
  } else if (tagFilterModalEl && !tagFilterModalEl.classList.contains("hidden")) {
    closeTagFilterModal();
    tagFilterBtn?.setAttribute("aria-expanded", "false");
  } else if (songTagsModalEl && !songTagsModalEl.classList.contains("hidden")) {
    closeSongTagsModal();
  }
});

// Akkord-Toolbar (Lieder & Setliste)
const chordToolbars = [
  {
    toolbar: document.getElementById("chord-toolbar"),
    toggleBtn: document.getElementById("toggle-chords-btn"),
    controls: document.getElementById("transpose-controls"),
    downBtn: document.getElementById("transpose-down-btn"),
    valueEl: document.getElementById("transpose-value"),
    upBtn: document.getElementById("transpose-up-btn"),
    resetBtn: document.getElementById("transpose-reset-btn"),
  },
  {
    toolbar: document.getElementById("setlist-chord-toolbar"),
    toggleBtn: document.getElementById("setlist-toggle-chords-btn"),
    controls: document.getElementById("setlist-transpose-controls"),
    downBtn: document.getElementById("setlist-transpose-down-btn"),
    valueEl: document.getElementById("setlist-transpose-value"),
    upBtn: document.getElementById("setlist-transpose-up-btn"),
    resetBtn: document.getElementById("setlist-transpose-reset-btn"),
  },
];
function getDisplayLyricsForSong(song) {
  if (!song) return "";
  if (showChordsEnabled && song.chordLyrics) {
    return song.chordLyrics;
  }
  return song.lyrics || "";
}

function updateChordToolbarUi() {
  const isSetlistView = pageViews["view-setlist"]?.classList.contains("active");
  const currentSongObj = isSetlistView ? activeSetlistSong : activeSong;
  const hasChords = Boolean(
  currentSongObj &&
    (String(currentSongObj.chordLyrics || "").trim() || songHasChords(currentSongObj.lyrics))
);
  const isOn = Boolean(showChordsEnabled);
  const formattedSteps =
  
    currentTransposeSteps > 0 ? `+${currentTransposeSteps}` : String(currentTransposeSteps);

  chordToolbars.forEach(({ toolbar, toggleBtn, controls, valueEl, resetBtn }) => {
    if (!toolbar) return;
    toolbar.classList.toggle("hidden", !hasChords);

    if (toggleBtn) {
      const statusLabel = isOn ? "Akkorde an" : "Akkorde aus";
      toggleBtn.classList.toggle("is-active", isOn);
      toggleBtn.setAttribute("aria-pressed", String(isOn));
      toggleBtn.setAttribute("aria-label", statusLabel);
      toggleBtn.setAttribute("title", statusLabel);
    }
    if (controls) {
      setTransposeControlsVisible(controls, isOn);
    }
    if (valueEl) {
      valueEl.textContent = formattedSteps;
    }
    if (resetBtn) {
      const isZero = currentTransposeSteps === 0;
      resetBtn.classList.remove("hidden");
      resetBtn.hidden = false;
      resetBtn.disabled = isZero;
      resetBtn.classList.toggle("is-placeholder", isZero);
    }
  });
}

chordToolbars.forEach(({ toggleBtn, downBtn, upBtn, resetBtn }) => {
  toggleBtn?.addEventListener("click", () => {
    showChordsEnabled = !showChordsEnabled;
    saveShowChordsPref(showChordsEnabled);
    updateChordToolbarUi();
    refreshLiveHighlights();
    toggleBtn.blur();
  });

  downBtn?.addEventListener("click", () => {
    currentTransposeSteps = currentTransposeSteps <= -11 ? 0 : currentTransposeSteps - 1;
    updateChordToolbarUi();
    refreshLiveHighlights();
  });

  upBtn?.addEventListener("click", () => {
    currentTransposeSteps = currentTransposeSteps >= 11 ? 0 : currentTransposeSteps + 1;
    updateChordToolbarUi();
    refreshLiveHighlights();
  });

  resetBtn?.addEventListener("click", () => {
    currentTransposeSteps = 0;
    updateChordToolbarUi();
    refreshLiveHighlights();
    resetBtn.blur();
  });
});

// Auto-Sync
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
  if (!document.hidden && navigator.onLine && getSavedSheetId()) loadSongs(true);
});

window.addEventListener("focus", () => {
  if (navigator.onLine && getSavedSheetId()) loadSongs(true);
});

window.addEventListener("online", () => {
  if (getSavedSheetId()) loadSongs(true);
});

// Initialisierung
renderSectionColorsSettings();
syncPenViewState();
startAutoSync();
hydrateSvgIcons();

if (!getSavedSheetId()) {
  navigateTo("view-settings");
} else {
  navigateTo("view-home");
  loadSongs();
  preparePenForCurrentSheet?.();
}

const TRANSPOSE_ANIM_MS = 220;
const transposeHideTimers = new WeakMap();
const transposeLastVisible = new WeakMap();

function setTransposeControlsVisible(controlsEl, visible) {
  if (!controlsEl) return;

  const wasVisible = transposeLastVisible.get(controlsEl);
  if (wasVisible === visible && !controlsEl.classList.contains("is-closing")) {
    return;
  }
  transposeLastVisible.set(controlsEl, visible);

  const existingTimer = transposeHideTimers.get(controlsEl);
  if (existingTimer) {
    window.clearTimeout(existingTimer);
    transposeHideTimers.delete(controlsEl);
  }

  if (visible) {
    controlsEl.classList.remove("hidden", "is-closing");
    controlsEl.classList.add("is-entering");

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        controlsEl.classList.remove("is-entering");
      });
    });
  } else {
    if (controlsEl.classList.contains("hidden")) return;
    controlsEl.classList.remove("is-entering");
    controlsEl.classList.add("is-closing");

    const timerId = window.setTimeout(() => {
      controlsEl.classList.add("hidden");
      controlsEl.classList.remove("is-closing");
      transposeHideTimers.delete(controlsEl);
    }, TRANSPOSE_ANIM_MS);

    transposeHideTimers.set(controlsEl, timerId);
  }
}