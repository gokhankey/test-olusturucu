const storageKey = "soru-sinav-atolyesi-draft-v2";
const cropSourceDbName = "aren-academy-testmaker-crop-sources";
const workspaceDraftDbName = "aren-academy-testmaker-workspace";
const IMAGE_EDIT_PREFS_KEY = "aren-sinav-image-edit-prefs-v1";
const NEW_FEATURE_EXPIRES_AT = Date.parse("2027-01-04T23:59:59+03:00");
const WHATS_NEW_DISMISSED_KEY = "aren-sinav-whats-new-20261220";
const WHATS_NEW_SESSION_KEY = "aren-sinav-whats-new-session-20261220";
const PUBLIC_APP_URL = "https://gokhankey.github.io/test-olusturucu/";
let cropSourceDbPromise;
let workspaceDraftDbPromise;
let workspaceAutoSaveReady = false;
let workspaceSaveTimer = null;
let deferredInstallPrompt = null;

function defaultCustomOptic() {
  return { mode: "auto", src: "", name: "", widthPercent: 100, placement: "inline" };
}

function defaultCropToolSizes() {
  return { erase: 12, pen: 3, text: 18 };
}

function clampImageToolSize(mode, value) {
  const minimum = mode === "text" ? 8 : 1;
  const maximum = mode === "pen" ? 24 : 72;
  const fallback = defaultCropToolSizes()[mode] || minimum;
  const parsed = Number(value);
  return clamp(Math.round(Number.isFinite(parsed) ? parsed : fallback), minimum, maximum);
}

function loadImageEditPrefs() {
  try {
    const raw = window.localStorage.getItem(IMAGE_EDIT_PREFS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    if (["erase", "pen", "text"].includes(parsed.lastImageEditTool)) {
      state.lastImageEditTool = parsed.lastImageEditTool;
    }
    if (["select", "erase", "pen", "text"].includes(parsed.lastCropEditMode)) {
      state.lastCropEditMode = parsed.lastCropEditMode;
    }
    if (parsed.sizes && typeof parsed.sizes === "object") {
      ["erase", "pen", "text"].forEach((mode) => {
        if (parsed.sizes[mode] !== undefined) {
          state.cropToolSizes[mode] = clampImageToolSize(mode, parsed.sizes[mode]);
        }
      });
    }
    if (typeof parsed.color === "string" && /^#[0-9a-f]{6}$/i.test(parsed.color)) {
      state.cropToolColor = parsed.color.toLowerCase();
    }
  } catch {
    // Ignore storage read errors in restricted contexts.
  }
}

function saveImageEditPrefs() {
  try {
    window.localStorage.setItem(
      IMAGE_EDIT_PREFS_KEY,
      JSON.stringify({
        lastImageEditTool: state.lastImageEditTool,
        lastCropEditMode: state.lastCropEditMode,
        sizes: {
          erase: clampImageToolSize("erase", state.cropToolSizes.erase),
          pen: clampImageToolSize("pen", state.cropToolSizes.pen),
          text: clampImageToolSize("text", state.cropToolSizes.text),
        },
        color: state.cropToolColor,
      }),
    );
  } catch {
    // Ignore storage write errors in restricted contexts.
  }
}

function resetImageEditPrefs() {
  state.lastImageEditTool = "pen";
  state.lastCropEditMode = "select";
  state.cropToolSizes = defaultCropToolSizes();
  state.cropToolColor = "#17283b";
  try {
    window.localStorage.removeItem(IMAGE_EDIT_PREFS_KEY);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  updateCropModeUi();
}

const state = {
  examKind: "written",
  questions: [],
  pdfs: [],
  cropSourcesDeleting: false,
  sections: [{ id: "default-section", start: 0, title: "", resetNumbering: false, newPage: false }],
  currentPdfId: null,
  pdfScale: 1.35,
  docZoom: 1,
  isSelecting: false,
  selection: null,
  selectedAnswer: "",
  editingCropId: null,
  cropZoom: "fit",
  cropTrim: true,
  cropMode: "select",
  cropFitScale: 1,
  cropDisplayScale: 1,
  cropNativeSize: null,
  cropTouches: new Map(),
  pinchGesture: null,
  lastImageEditTool: "pen",
  lastCropEditMode: "select",
  cropToolSizes: defaultCropToolSizes(),
  cropToolColor: "#17283b",
  cropEdits: [],
  cropEditGesture: null,
  cropTextGesture: null,
  selectedCropText: null,
  pendingCropTextPoint: null,
  imageEditor: null,
  cropRenderVersion: 0,
  cropRendering: false,
  documentVariants: [],
  documentGroup: "",
  draggedQuestionId: null,
  moveArmedQuestionId: null,
  selectedQuestionIds: new Set(),
  selectionMode: false,
  selectionAnchorId: null,
  heightQuestionIds: [],
  gapTarget: "global",
  gapQuestionId: null,
  splitQuestionId: null,
  splitIndex: null,
  drawingTool: "segment",
  drawingDown: false,
  drawingStart: null,
  drawingTextArmed: false,
  drawingItems: [],
  drawingUndoStack: [],
  drawingRedoStack: [],
  drawingPreview: null,
  selectedDrawingIndex: null,
  drawingTransform: null,
  editingDrawingItemIndex: null,
  drawingColor: "#111827",
  drawingWidth: 2.5,
  drawingDashed: false,
  drawingSnap: true,
  drawingShowGrid: true,
  drawingExportGrid: false,
  drawingPointIndex: 0,
  drawingPendingTextPoint: null,
  drawingActivePointerId: null,
  editingEditorDrawingImg: null,
  editingManualQuestionId: null,
  activeEditorTableCell: null,
  activeEditorImage: null,
  savedEditorRange: null,
  activeEqTab: "frac",
  imageTarget: "question",
  settings: {
    accentColor: "#0f2f57",
    globalGap: 0,
    margins: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 },
    watermark: { enabled: false, type: "text", text: "", image: "", opacity: 20, size: 90, angle: 45, color: "#000000" },
    printOptions: { lineTextToggle: false, lineTextValue: "", compactMeta: false, preserveTitleCase: false, centerMeta: false, negativeWatermark: false, hideBooklet: false },
    customOptic: defaultCustomOptic(),
  },
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const els = {
  modeTabs: $$(".mode-tab"),
  navItems: $$(".nav-item[data-nav]"),
  logoutLink: $("#logoutLink"),
  cropBadge: $("#cropBadge"),
  basicPanel: $("#basicPanel"),
  advancedPanel: $("#advancedPanel"),
  advancedToggleBtn: $("#advancedToggleBtn"),
  advancedDoneBtn: $("#advancedDoneBtn"),
  quickSaveBtn: $("#quickSaveBtn"),
  testTitle: $("#testTitle"),
  schoolName: $("#schoolName"),
  pageLayout: $("#pageLayout"),
  paperLayoutField: $("#paperLayoutField"),
  layoutPreviewToggle: $("#layoutPreviewToggle"),
  layoutPreviewPopover: $("#layoutPreviewPopover"),
  writtenType: $("#writtenType"),
  customExamTitle: $("#customExamTitle"),
  teacherName: $("#teacherName"),
  descriptionField: $("#descriptionField"),
  className: $("#className"),
  groupName: $("#groupName"),
  questionGapToggle: $("#questionGapToggle"),
  teacherOption: $("#teacherOption"),
  answerKeyOption: $("#answerKeyOption"),
  includeTeacher: $("#includeTeacher"),
  includeAnswerKey: $("#includeAnswerKey"),
  includeOptic: $("#includeOptic"),
  autoFitMode: $("#autoFitMode"),
  opticCustomPanel: $("#opticCustomPanel"),
  opticCustomControls: $("#opticCustomControls"),
  opticFileInput: $("#opticFileInput"),
  opticUploadLabel: $("#opticUploadLabel"),
  opticPreviewCard: $("#opticPreviewCard"),
  opticPreviewImg: $("#opticPreviewImg"),
  opticPreviewName: $("#opticPreviewName"),
  clearCustomOpticBtn: $("#clearCustomOpticBtn"),
  opticPlacement: $("#opticPlacement"),
  opticWidthRange: $("#opticWidthRange"),
  opticWidthLabel: $("#opticWidthLabel"),
  autoDetectCropsBtn: $("#autoDetectCropsBtn"),
  whatsNewBtn: $("#whatsNewBtn"),
  shareAppBtn: $("#shareAppBtn"),
  sideShareAppBtn: $("#sideShareAppBtn"),
  installPwaBtn: $("#installPwaBtn"),
  whatsNewModal: $("#whatsNewModal"),
  closeWhatsNewBtn: $("#closeWhatsNewBtn"),
  dismissWhatsNewForeverBtn: $("#dismissWhatsNewForeverBtn"),
  preparePaperBtn: $("#preparePaperBtn"),
  smartLayout: $("#smartLayout"),
  watermarkToggle: $("#watermarkToggle"),
  paperColor: $("#paperColor"),
  paperSize: $("#paperSize"),
  orientation: $("#orientation"),
  columnCount: $("#columnCount"),
  marginPreset: $("#marginPreset"),
  customMarginsBtn: $("#customMarginsBtn"),
  otherSettingsBtn: $("#otherSettingsBtn"),
  marginTopLabel: $("#marginTopLabel"),
  marginBottomLabel: $("#marginBottomLabel"),
  marginLeftLabel: $("#marginLeftLabel"),
  marginRightLabel: $("#marginRightLabel"),
  questionGrid: $("#questionGrid"),
  emptyState: $("#emptyState"),
  chooseDeviceBtn: $("#chooseDeviceBtn"),
  openCropBtn: $("#openCropBtn"),
  openEditorBtn: $("#openEditorBtn"),
  restoreDraftBtn: $("#restoreDraftBtn"),
  floatingDock: $("#floatingDock"),
  loadedCountText: $("#loadedCountText"),
  dockAddBtn: $("#dockAddBtn"),
  dockClearBtn: $("#dockClearBtn"),
  dockSaveBtn: $("#dockSaveBtn"),
  dockSettingsJumpBtn: $("#dockSettingsJumpBtn"),
  dockSettingsJumpText: $("#dockSettingsJumpText"),
  dockPreviewBtn: $("#dockPreviewBtn"),
  pdfInput: $("#pdfInput"),
  mediaInput: $("#mediaInput"),
  packageInput: $("#packageInput"),
  imageInput: $("#imageInput"),
  cropStartModal: $("#cropStartModal"),
  cropStartDrop: $("#cropStartDrop"),
  cropStartInput: $("#cropStartInput"),
  pdfModal: $("#pdfModal"),
  pdfSelect: $("#pdfSelect"),
  deletePdfBtn: $("#deletePdfBtn"),
  deleteAllPdfsBtn: $("#deleteAllPdfsBtn"),
  pdfSettingsBtn: $("#pdfSettingsBtn"),
  pdfModalInput: $("#pdfModalInput"),
  closePdfBtn: $("#closePdfBtn"),
  pdfViewer: $("#pdfViewer"),
  pdfCanvasWrap: $("#pdfCanvasWrap"),
  pdfCanvas: $("#pdfCanvas"),
  pdfZoomOutBtn: $("#pdfZoomOutBtn"),
  pdfZoomInBtn: $("#pdfZoomInBtn"),
  pdfZoomValue: $("#pdfZoomValue"),
  pdfOverlayLayer: $("#pdfOverlayLayer"),
  selectionBox: $("#selectionBox"),
  cropEditPreview: $("#cropEditPreview"),
  cropTextBoxes: $("#cropTextBoxes"),
  cropEditControls: $("#cropEditControls"),
  cropToolLabel: $("#cropToolLabel"),
  eraseCropModeBtn: $("#eraseCropModeBtn"),
  penCropModeBtn: $("#penCropModeBtn"),
  textCropModeBtn: $("#textCropModeBtn"),
  cropToolSize: $("#cropToolSize"),
  cropToolSizeValue: $("#cropToolSizeValue"),
  cropToolColorWrap: $("#cropToolColorWrap"),
  cropToolColor: $("#cropToolColor"),
  undoCropEditBtn: $("#undoCropEditBtn"),
  clearCropEditsBtn: $("#clearCropEditsBtn"),
  cropTextModal: $("#cropTextModal"),
  cropTextValue: $("#cropTextValue"),
  questionImageModal: $("#questionImageModal"),
  questionImageCanvas: $("#questionImageCanvas"),
  questionImageSize: $("#questionImageSize"),
  questionImageSizeValue: $("#questionImageSizeValue"),
  questionImageColor: $("#questionImageColor"),
  questionImageColorWrap: $("#questionImageColorWrap"),
  questionImageTextPanel: $("#questionImageTextPanel"),
  questionImageText: $("#questionImageText"),
  undoQuestionImageBtn: $("#undoQuestionImageBtn"),
  clearQuestionImageBtn: $("#clearQuestionImageBtn"),
  addCropTextBtn: $("#addCropTextBtn"),
  selectionConfirm: $("#selectionConfirm"),
  confirmCropBtn: $("#confirmCropBtn"),
  prevPdfPageBtn: $("#prevPdfPageBtn"),
  nextPdfPageBtn: $("#nextPdfPageBtn"),
  pdfPageSelect: $("#pdfPageSelect"),
  pdfQuestionTotal: $("#pdfQuestionTotal"),
  uploadPdfQuestionsBtn: $("#uploadPdfQuestionsBtn"),
  gapModal: $("#gapModal"),
  gapSelect: $("#gapSelect"),
  gapCustomWrap: $("#gapCustomWrap"),
  gapCustomValue: $("#gapCustomValue"),
  gapValueLabel: $("#gapValueLabel"),
  gapFirstNo: $("#gapFirstNo"),
  gapSecondNo: $("#gapSecondNo"),
  gapOkBtn: $("#gapOkBtn"),
  gapCancelBtn: $("#gapCancelBtn"),
  splitModal: $("#splitModal"),
  splitBeforeName: $("#splitBeforeName"),
  splitAfterName: $("#splitAfterName"),
  splitBeforeRange: $("#splitBeforeRange"),
  splitAfterRange: $("#splitAfterRange"),
  splitResetNumber: $("#splitResetNumber"),
  splitNewPage: $("#splitNewPage"),
  splitOkBtn: $("#splitOkBtn"),
  splitCancelBtn: $("#splitCancelBtn"),
  otherSettingsModal: $("#otherSettingsModal"),
  watermarkModal: $("#watermarkModal"),
  watermarkText: $("#watermarkText"),
  wmOpacity: $("#wmOpacity"),
  wmSize: $("#wmSize"),
  wmAngle: $("#wmAngle"),
  wmColor: $("#wmColor"),
  wmOpacityLabel: $("#wmOpacityLabel"),
  wmSizeLabel: $("#wmSizeLabel"),
  wmAngleLabel: $("#wmAngleLabel"),
  watermarkOkBtn: $("#watermarkOkBtn"),
  marginsModal: $("#marginsModal"),
  marginTop: $("#marginTop"),
  marginBottom: $("#marginBottom"),
  marginLeft: $("#marginLeft"),
  marginRight: $("#marginRight"),
  marginsOkBtn: $("#marginsOkBtn"),
  editorModal: $("#editorModal"),
  closeEditorBtn: $("#closeEditorBtn"),
  editorWordStats: $("#editorWordStats"),
  toolsMenuBtn: $("#toolsMenuBtn"),
  toolsDropdown: $("#toolsDropdown"),
  insertEquationBtn: $("#insertEquationBtn"),
  openDrawingBtn: $("#openDrawingBtn"),
  insertChoices4Btn: $("#insertChoices4Btn"),
  insertChoices5Btn: $("#insertChoices5Btn"),
  wordCountBtn: $("#wordCountBtn"),
  clearEditorBtn: $("#clearEditorBtn"),
  questionEditor: $("#questionEditor"),
  editorContextBar: $("#editorContextBar"),
  editorTableActions: $("#editorTableActions"),
  editorImageActions: $("#editorImageActions"),
  reeditDrawingBtn: $("#reeditDrawingBtn"),
  editorFont: $("#editorFont"),
  editorSize: $("#editorSize"),
  insertImageBtn: $("#insertImageBtn"),
  insertTableBtn: $("#insertTableBtn"),
  insertSigmaBtn: $("#insertSigmaBtn"),
  insertOmegaBtn: $("#insertOmegaBtn"),
  insertSymbolBtn: $("#insertSymbolBtn"),
  tablePickerPopover: $("#tablePickerPopover"),
  tableGridPicker: $("#tableGridPicker"),
  tableGridLabel: $("#tableGridLabel"),
  tableRowsInput: $("#tableRowsInput"),
  tableColsInput: $("#tableColsInput"),
  tableHeaderToggle: $("#tableHeaderToggle"),
  confirmInsertTableBtn: $("#confirmInsertTableBtn"),
  equationPickerPopover: $("#equationPickerPopover"),
  eqNumInput: $("#eqNumInput"),
  eqDenInput: $("#eqDenInput"),
  eqRootDegInput: $("#eqRootDegInput"),
  eqRootValInput: $("#eqRootValInput"),
  eqBaseInput: $("#eqBaseInput"),
  eqSupInput: $("#eqSupInput"),
  eqSubInput: $("#eqSubInput"),
  eqLivePreview: $("#eqLivePreview"),
  confirmInsertEquationBtn: $("#confirmInsertEquationBtn"),
  symbolPickerPopover: $("#symbolPickerPopover"),
  editorQuestionType: $("#editorQuestionType"),
  uploadEditorQuestionBtn: $("#uploadEditorQuestionBtn"),
  drawingModal: $("#drawingModal"),
  drawingCanvas: $("#drawingCanvas"),
  drawingHint: $("#drawingHint"),
  drawingDashedToggle: $("#drawingDashedToggle"),
  drawingSnapToggle: $("#drawingSnapToggle"),
  drawingShowGridToggle: $("#drawingShowGridToggle"),
  drawingUndoBtn: $("#drawingUndoBtn"),
  drawingRedoBtn: $("#drawingRedoBtn"),
  drawingDuplicateBtn: $("#drawingDuplicateBtn"),
  drawingDeleteSelectedBtn: $("#drawingDeleteSelectedBtn"),
  drawingClearBtn: $("#drawingClearBtn"),
  drawingItemCount: $("#drawingItemCount"),
  drawingExportGridToggle: $("#drawingExportGridToggle"),
  cancelDrawingFooterBtn: $("#cancelDrawingFooterBtn"),
  drawingTextPopover: $("#drawingTextPopover"),
  drawingTextInput: $("#drawingTextInput"),
  confirmDrawingTextBtn: $("#confirmDrawingTextBtn"),
  cancelDrawingTextBtn: $("#cancelDrawingTextBtn"),
  moreDrawingBtn: $("#moreDrawingBtn"),
  moreDrawingModal: $("#moreDrawingModal"),
  closeMoreDrawingBtn: $("#closeMoreDrawingBtn"),
  insertDrawingBtn: $("#insertDrawingBtn"),
  closeDrawingBtn: $("#closeDrawingBtn"),
  documentModal: $("#documentModal"),
  closeDocumentBtn: $("#closeDocumentBtn"),
  finalPaper: $("#finalPaper"),
  docName: $("#docName"),
  docAutoFitSelect: $("#docAutoFitSelect"),
  docZoomOutBtn: $("#docZoomOutBtn"),
  docZoomFitBtn: $("#docZoomFitBtn"),
  docZoomInBtn: $("#docZoomInBtn"),
  downloadDocBtn: $("#downloadDocBtn"),
  docPageStatus: $("#docPageStatus"),
  docInfoLine: $("#docInfoLine"),
  sideDownloadBtn: $("#sideDownloadBtn"),
  sideEmailBtn: $("#sideEmailBtn"),
  sidePdfEmailBtn: $("#sidePdfEmailBtn"),
  emailModal: $("#emailModal"),
  emailTo: $("#emailTo"),
  emailSubject: $("#emailSubject"),
  emailMessage: $("#emailMessage"),
  emailFileName: $("#emailFileName"),
  emailShareBtn: $("#emailShareBtn"),
  emailAppBtn: $("#emailAppBtn"),
  imagePreviewModal: $("#imagePreviewModal"),
  previewImage: $("#previewImage"),
  toast: $("#toast"),
};

const pdfCtx = els.pdfCanvas.getContext("2d");
const drawCtx = els.drawingCanvas.getContext("2d");

function isMemberEdition() {
  return window.location.pathname.startsWith("/app/");
}

async function init() {
  const memberEdition = isMemberEdition();
  document.body.classList.toggle("member-edition", memberEdition);
  if (els.logoutLink) els.logoutLink.hidden = !memberEdition;
  if (memberEdition) {
    document.querySelectorAll(".layout-preview-sheet .preview-school").forEach((el) => {
      el.textContent = "AREN ACADEMY";
    });
  }
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "./vendor/pdf.worker.min.js";
  }

  applyNewFeaturePromoState();
  bindEvents();
  buildTableGridPicker();
  updateEquationPreview();
  updateEditorWordStats();
  updateDrawingControlsUi();
  loadImageEditPrefs();
  updateCropModeUi();
  updateCustomOpticUi();
  applyExamMode();
  renderQuestionGrid();
  updateBadges();
  redrawDrawingCanvas();
  refreshIcons();
  await restoreCropSources();
  await restoreWorkspaceDraft();
  workspaceAutoSaveReady = true;
  updateBadges();
  maybeShowWhatsNew();
}

function bindEvents() {
  els.modeTabs.forEach((button) => {
    button.addEventListener("click", () => {
      state.examKind = button.dataset.examKind;
      showBasicPanel();
      applyExamMode();
    });
  });

  els.navItems.forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.nav === "crop") openCropTool();
      if (button.dataset.nav === "editor") openEditor();
    });
  });

  els.advancedToggleBtn.addEventListener("click", showAdvancedPanel);
  els.advancedDoneBtn.addEventListener("click", showBasicPanel);
  els.quickSaveBtn.addEventListener("click", exportQuestionPackage);
  els.restoreDraftBtn.addEventListener("click", () => openFilePicker(els.packageInput));
  els.openCropBtn.addEventListener("click", openCropTool);
  els.openEditorBtn.addEventListener("click", openEditor);
  els.preparePaperBtn.addEventListener("click", openDocumentPreview);
  bindLayoutPreview();
  els.dockAddBtn.addEventListener("click", () => openFilePicker(els.mediaInput));
  els.dockClearBtn.addEventListener("click", clearAllQuestions);
  els.dockSaveBtn.addEventListener("click", exportQuestionPackage);
  els.dockSettingsJumpBtn?.addEventListener("click", handleDockSettingsJump);
  els.dockPreviewBtn?.addEventListener("click", openDocumentPreview);
  window.addEventListener("scroll", updateDockJumpDirection, { passive: true });
  window.addEventListener("resize", updateDockJumpDirection);

  els.pdfInput.addEventListener("change", (event) => loadPdfFiles(event.target.files));
  els.mediaInput.addEventListener("change", handleMediaFiles);
  els.cropStartInput.addEventListener("change", handleCropStartFiles);
  els.pdfModalInput.addEventListener("change", handleCropStartFiles);
  els.packageInput.addEventListener("change", importQuestionPackage);
  els.imageInput.addEventListener("change", importImagesAsQuestions);

  els.cropStartModal.addEventListener("click", (event) => {
    if (event.target === els.cropStartModal) closeModal(els.cropStartModal);
  });
  [els.cropStartDrop, els.cropStartInput].forEach((target) => {
    target.addEventListener("dragover", (event) => {
      event.preventDefault();
      els.cropStartDrop.classList.add("drag-over");
    });
    target.addEventListener("dragleave", () => els.cropStartDrop.classList.remove("drag-over"));
    target.addEventListener("drop", handleCropStartDrop);
  });

  els.closePdfBtn.addEventListener("click", closePdfModal);
  els.pdfSettingsBtn.addEventListener("click", () => {
    const zoomSelect = $("#cropZoom");
    zoomSelect.querySelector('[value="custom"]').textContent = `Özel (${els.pdfZoomValue.value})`;
    zoomSelect.value = Array.from(zoomSelect.options).some((option) => option.value === state.cropZoom) ? state.cropZoom : "custom";
    $("#cropTrim").checked = state.cropTrim;
    openModal($("#cropSettingsModal"));
  });
  $("#cropSettingsOkBtn").addEventListener("click", async () => {
    const zoom = $("#cropZoom").value;
    state.cropTrim = $("#cropTrim").checked;
    closeModal($("#cropSettingsModal"));
    if (zoom !== "custom" && state.cropNativeSize) {
      const rect = els.pdfViewer.getBoundingClientRect();
      applyCropDisplayScale(zoom === "fit" ? state.cropFitScale : Number(zoom), rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
    await renderPdfPage({ preserveSelection: true });
  });
  els.pdfSelect.addEventListener("change", async () => {
    state.currentPdfId = els.pdfSelect.value;
    await renderPdfPage();
  });
  els.deletePdfBtn.addEventListener("click", deleteCurrentCropSource);
  els.deleteAllPdfsBtn.addEventListener("click", deleteAllCropSources);
  els.prevPdfPageBtn.addEventListener("click", () => changePdfPage(-1));
  els.nextPdfPageBtn.addEventListener("click", () => changePdfPage(1));
  els.pdfZoomOutBtn.addEventListener("click", () => zoomCropBy(1 / 1.5));
  els.pdfZoomInBtn.addEventListener("click", () => zoomCropBy(1.5));
  els.pdfPageSelect.addEventListener("change", () => setPdfPage(Number(els.pdfPageSelect.value)));
  els.uploadPdfQuestionsBtn.addEventListener("click", markPdfQuestionsLoaded);

  els.pdfCanvasWrap.addEventListener("pointerdown", startPdfSelection);
  window.addEventListener("pointermove", movePdfSelection);
  window.addEventListener("pointerup", finishPdfSelection);
  window.addEventListener("pointercancel", (event) => finishPdfSelection(event));
  window.addEventListener("resize", () => {
    if (!els.pdfModal.classList.contains("hidden")) {
      clearTimeout(renderPdfPage.resizeTimer);
      renderPdfPage.resizeTimer = setTimeout(() => renderPdfPage({ preserveSelection: true }), 150);
    }
  });
  $("#cancelCropBtn").addEventListener("click", clearSelection);
  $$("[data-crop-mode]").forEach((button) => button.addEventListener("click", () => setCropMode(button.dataset.cropMode)));
  els.cropToolSize.addEventListener("input", () => setCropToolSize(els.cropToolSize.value));
  els.cropToolSizeValue.addEventListener("change", () => setCropToolSize(els.cropToolSizeValue.value));
  els.cropToolColor.addEventListener("input", () => {
    state.cropToolColor = els.cropToolColor.value;
    saveImageEditPrefs();
  });
  els.undoCropEditBtn.addEventListener("click", () => {
    state.cropEdits.pop();
    if (!state.cropEdits.includes(state.selectedCropText)) state.selectedCropText = null;
    renderCropEditPreview();
  });
  els.clearCropEditsBtn.addEventListener("click", () => {
    state.cropEdits = [];
    state.selectedCropText = null;
    renderCropEditPreview();
  });
  els.addCropTextBtn.addEventListener("click", addCropText);
  bindQuestionImageEditor();
  els.confirmCropBtn.addEventListener("click", confirmPdfCrop);
  $$(".answer-picks button").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedAnswer = state.selectedAnswer === button.dataset.answer ? "" : button.dataset.answer;
      $$(".answer-picks button").forEach((item) => item.classList.toggle("active", item.dataset.answer === state.selectedAnswer));
    });
  });

  els.questionGapToggle.addEventListener("change", () => {
    if (els.questionGapToggle.checked) {
      openGapModal("global");
    } else {
      state.settings.globalGap = 0;
      renderQuestionGrid();
    }
  });
  els.gapSelect.addEventListener("change", () => {
    updateGapCustomState();
  });
  els.gapCustomValue.addEventListener("input", updateGapCustomState);
  els.gapOkBtn.addEventListener("click", applyGapModal);
  els.gapCancelBtn.addEventListener("click", closeGapModal);
  els.splitOkBtn.addEventListener("click", applySplitModal);
  els.splitCancelBtn.addEventListener("click", () => closeModal(els.splitModal));
  bindQuestionSelection();
  $("#questionHeightRange").addEventListener("input", (event) => updateQuestionHeightPreview(event.target.value));
  $("#questionHeightValue").addEventListener("input", (event) => {
    if (event.target.value !== "") updateQuestionHeightPreview(event.target.value);
  });
  $("#resetQuestionHeightBtn").addEventListener("click", () => updateQuestionHeightPreview(100));
  $("#applyQuestionHeightBtn").addEventListener("click", applyQuestionHeight);

  els.writtenType.addEventListener("change", applyExamMode);
  els.includeTeacher.addEventListener("change", applyExamMode);
  els.includeOptic.addEventListener("change", updateCustomOpticUi);
  $$("[data-optic-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.settings.customOptic = { ...defaultCustomOptic(), ...state.settings.customOptic, mode: button.dataset.opticMode };
      updateCustomOpticUi();
    });
  });
  els.opticFileInput?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (file) await loadCustomOpticFile(file);
    event.target.value = "";
  });
  els.clearCustomOpticBtn?.addEventListener("click", () => {
    state.settings.customOptic = { ...defaultCustomOptic(), ...state.settings.customOptic, src: "", name: "" };
    updateCustomOpticUi();
  });
  els.opticPlacement?.addEventListener("change", () => {
    state.settings.customOptic = { ...defaultCustomOptic(), ...state.settings.customOptic, placement: els.opticPlacement.value };
  });
  els.opticWidthRange?.addEventListener("input", () => {
    const widthPercent = clamp(Number(els.opticWidthRange.value) || 100, 35, 100);
    state.settings.customOptic = { ...defaultCustomOptic(), ...state.settings.customOptic, widthPercent };
    if (els.opticWidthLabel) els.opticWidthLabel.textContent = `%${widthPercent}`;
  });
  els.autoFitMode?.addEventListener("change", () => {
    if (els.docAutoFitSelect) els.docAutoFitSelect.value = els.autoFitMode.value;
  });
  els.docAutoFitSelect?.addEventListener("change", () => {
    if (els.autoFitMode) els.autoFitMode.value = els.docAutoFitSelect.value;
    refreshDocumentPreview();
  });
  els.autoDetectCropsBtn?.addEventListener("click", autoDetectPageQuestions);
  els.whatsNewBtn?.addEventListener("click", () => openWhatsNewModal("autodetect"));
  els.shareAppBtn?.addEventListener("click", shareAppLink);
  els.sideShareAppBtn?.addEventListener("click", shareAppLink);
  els.installPwaBtn?.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    try {
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
    } catch {}
    deferredInstallPrompt = null;
    els.installPwaBtn?.classList.add("hidden");
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    els.installPwaBtn?.classList.remove("hidden");
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    els.installPwaBtn?.classList.add("hidden");
    showToast("Aren Sınav Atölyesi ana ekrana eklendi");
  });
  $$("[data-whats-new-select]").forEach((button) => {
    button.addEventListener("click", () => selectWhatsNewTab(button.dataset.whatsNewSelect));
  });
  $$("[data-whats-new-tab]").forEach((badge) => {
    badge.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openWhatsNewModal(badge.dataset.whatsNewTab);
    });
    badge.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.stopPropagation();
        openWhatsNewModal(badge.dataset.whatsNewTab);
      }
    });
  });
  els.closeWhatsNewBtn?.addEventListener("click", () => {
    try { sessionStorage.setItem(WHATS_NEW_SESSION_KEY, "1"); } catch {}
    closeModal(els.whatsNewModal);
  });
  els.dismissWhatsNewForeverBtn?.addEventListener("click", () => {
    try {
      localStorage.setItem(WHATS_NEW_DISMISSED_KEY, "1");
      sessionStorage.setItem(WHATS_NEW_SESSION_KEY, "1");
    } catch {}
    closeModal(els.whatsNewModal);
  });
  els.otherSettingsBtn.addEventListener("click", () => {
    Object.entries(state.settings.printOptions).forEach(([key, value]) => {
      const input = document.getElementById(key);
      if (input.type === "checkbox") input.checked = value;
      else input.value = value;
    });
    openModal(els.otherSettingsModal);
  });
  $("#otherSettingsOkBtn").addEventListener("click", () => {
    Object.keys(state.settings.printOptions).forEach((key) => {
      const input = document.getElementById(key);
      state.settings.printOptions[key] = input.type === "checkbox" ? input.checked : input.value.trim();
    });
    closeModal(els.otherSettingsModal);
    scheduleWorkspaceAutoSave();
  });
  els.watermarkToggle.addEventListener("change", () => {
    if (els.watermarkToggle.checked) openWatermarkModal();
    else state.settings.watermark.enabled = false;
  });
  $$("input[name='watermarkType']").forEach((input) => input.addEventListener("change", updateWatermarkType));
  $("#watermarkImageInput").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const src = await fileToDataUrl(file);
      await loadImageFromSrc(src);
      $("#watermarkImagePreview").src = src;
      $("#watermarkImagePreview").classList.remove("hidden");
    } catch { showToast("Filigran görseli açılamadı"); }
    event.target.value = "";
  });
  [els.wmOpacity, els.wmSize, els.wmAngle].forEach((slider) => slider.addEventListener("input", updateWatermarkLabels));
  els.watermarkOkBtn.addEventListener("click", saveWatermark);
  els.customMarginsBtn.addEventListener("click", openMarginsModal);
  els.marginsOkBtn.addEventListener("click", saveMargins);
  els.marginPreset.addEventListener("change", applyMarginPreset);
  els.paperColor.addEventListener("input", () => setAccentColor(els.paperColor.value));
  $("#customColorBtn").addEventListener("click", () => openFilePicker(els.paperColor));
  $$("#colorSwatches .swatch[data-color]").forEach((button) => {
    button.addEventListener("click", () => setAccentColor(button.dataset.color));
  });

  $$("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.closest(".overlay")));
  });

  els.closeEditorBtn.addEventListener("click", () => {
    closeEditorPopovers();
    closeModal(els.editorModal);
  });
  els.toolsMenuBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    const opening = els.toolsDropdown.classList.contains("hidden");
    closeEditorPopovers();
    els.toolsDropdown.classList.toggle("hidden", !opening);
    els.toolsMenuBtn.setAttribute("aria-expanded", String(opening));
  });
  els.insertEquationBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    saveEditorSelection();
    toggleEditorPopover(els.equationPickerPopover, els.insertEquationBtn);
  });
  els.openDrawingBtn.addEventListener("click", () => {
    saveEditorSelection();
    closeEditorPopovers();
    openDrawingStudio();
  });
  els.insertChoices4Btn.addEventListener("click", () => insertChoiceTemplate(4));
  els.insertChoices5Btn.addEventListener("click", () => insertChoiceTemplate(5));
  els.wordCountBtn.addEventListener("click", () => {
    const text = stripHtml(els.questionEditor.innerHTML).trim();
    const count = text ? text.split(/\s+/).length : 0;
    showToast(`${count} kelime, ${text.length} karakter`);
    closeEditorPopovers();
  });
  els.clearEditorBtn.addEventListener("click", () => {
    els.questionEditor.innerHTML = "";
    state.savedEditorRange = null;
    updateEditorWordStats();
    closeEditorPopovers();
    els.questionEditor.focus();
  });
  ["keyup", "mouseup", "blur"].forEach((evName) => {
    els.questionEditor.addEventListener(evName, saveEditorSelection);
  });
  ["click", "keyup"].forEach((evName) => {
    els.questionEditor.addEventListener(evName, updateEditorContextBar);
  });
  els.editorContextBar.querySelectorAll("[data-table-action]").forEach((button) => {
    button.addEventListener("click", () => runEditorTableAction(button.dataset.tableAction));
  });
  els.editorContextBar.querySelectorAll("[data-img-size]").forEach((button) => {
    button.addEventListener("click", () => styleSelectedEditorImage({ width: button.dataset.imgSize }));
  });
  els.editorContextBar.querySelectorAll("[data-img-align]").forEach((button) => {
    button.addEventListener("click", () => styleSelectedEditorImage({ align: button.dataset.imgAlign }));
  });
  els.editorContextBar.querySelector("[data-img-action='delete']")?.addEventListener("click", () => {
    if (!state.activeEditorImage || !els.questionEditor.contains(state.activeEditorImage)) return;
    state.activeEditorImage.remove();
    clearSelectedEditorImage();
    updateEditorContextBar();
    updateEditorWordStats();
  });
  els.reeditDrawingBtn.addEventListener("click", () => {
    const img = state.activeEditorImage;
    if (!img || !img.dataset.drawingItems) return;
    saveEditorSelection();
    closeEditorPopovers();
    openDrawingStudio({ editImg: img });
  });
  els.questionEditor.addEventListener("input", () => {
    saveEditorSelection();
    updateEditorWordStats();
  });
  els.editorModal.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("click", () => {
      els.questionEditor.focus();
      document.execCommand(button.dataset.command, false, null);
      saveEditorSelection();
      updateEditorWordStats();
    });
  });
  els.editorFont.addEventListener("change", () => {
    els.questionEditor.focus();
    document.execCommand("fontName", false, els.editorFont.value);
    saveEditorSelection();
  });
  els.editorSize.addEventListener("change", () => {
    const px = Number.parseInt(els.editorSize.value, 10) || 12;
    els.questionEditor.focus();
    document.execCommand("fontSize", false, "3");
    els.questionEditor.querySelectorAll("font[size='3']").forEach((font) => {
      font.removeAttribute("size");
      font.style.fontSize = `${px}px`;
    });
    saveEditorSelection();
  });
  els.insertImageBtn.addEventListener("click", () => {
    saveEditorSelection();
    closeEditorPopovers();
    state.imageTarget = "editor";
    openFilePicker(els.imageInput);
  });
  els.insertTableBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    saveEditorSelection();
    toggleEditorPopover(els.tablePickerPopover, els.insertTableBtn);
  });
  els.confirmInsertTableBtn.addEventListener("click", () => {
    insertCustomTable(els.tableRowsInput.value, els.tableColsInput.value, els.tableHeaderToggle.checked);
  });
  [els.tableRowsInput, els.tableColsInput].forEach((input) => {
    input.addEventListener("input", () => {
      const r = clamp(Number.parseInt(els.tableRowsInput.value, 10) || 1, 1, 12);
      const c = clamp(Number.parseInt(els.tableColsInput.value, 10) || 1, 1, 10);
      highlightTableGrid(r, c);
    });
  });
  els.insertSigmaBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    saveEditorSelection();
    toggleEditorPopover(els.equationPickerPopover, els.insertSigmaBtn);
  });
  els.insertOmegaBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    saveEditorSelection();
    toggleEditorPopover(els.symbolPickerPopover, els.insertOmegaBtn);
  });
  els.insertSymbolBtn.addEventListener("click", () => {
    saveEditorSelection();
    insertChoiceTemplate(4);
  });
  els.equationPickerPopover.querySelectorAll("[data-eq-tab]").forEach((tab) => {
    tab.addEventListener("click", () => setEquationTab(tab.dataset.eqTab));
  });
  [els.eqNumInput, els.eqDenInput, els.eqRootDegInput, els.eqRootValInput, els.eqBaseInput, els.eqSupInput, els.eqSubInput].forEach((input) => {
    input.addEventListener("input", updateEquationPreview);
  });
  els.equationPickerPopover.querySelectorAll("[data-eq-preset]").forEach((button) => {
    button.addEventListener("click", () => insertEditorHtml(`<span class="math-expression">${escapeHtml(button.dataset.eqPreset)}</span>&nbsp;`));
  });
  els.confirmInsertEquationBtn.addEventListener("click", () => {
    const html = buildEquationHtml();
    if (html) insertEditorHtml(`${html}&nbsp;`);
  });
  els.symbolPickerPopover.querySelectorAll("[data-insert-symbol]").forEach((button) => {
    button.addEventListener("click", () => insertEditorHtml(escapeHtml(button.dataset.insertSymbol)));
  });
  document.addEventListener("pointerdown", (event) => {
    if (!els.editorModal.classList.contains("hidden") && !event.target.closest(".editor-popover, .menu-wrap, #insertTableBtn, #insertSigmaBtn, #insertOmegaBtn, #insertEquationBtn")) {
      closeEditorPopovers();
    }
    if (state.moveArmedQuestionId && !event.target.closest(".question-card")) {
      setMoveArmedQuestion(null);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.moveArmedQuestionId) setMoveArmedQuestion(null);
      if (!els.drawingTextPopover.classList.contains("hidden")) closeDrawingTextPopover();
      else if (!els.moreDrawingModal.classList.contains("hidden")) els.moreDrawingModal.classList.add("hidden");
      else if (!els.editorModal.classList.contains("hidden")) closeEditorPopovers();
    }
    if (!els.drawingModal.classList.contains("hidden") && document.activeElement !== els.drawingTextInput) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault();
        undoDrawing();
      } else if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === "y" || (event.key.toLowerCase() === "z" && event.shiftKey))) {
        event.preventDefault();
        redoDrawing();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
        event.preventDefault();
        duplicateSelectedDrawingItem();
      } else if (event.key === "Delete" || event.key === "Backspace") {
        if (state.selectedDrawingIndex !== null) {
          event.preventDefault();
          deleteSelectedDrawingItem();
        }
      } else if (event.key.toLowerCase() === "v" && !event.ctrlKey && !event.metaKey) {
        setDrawingTool("select");
      } else if (state.selectedDrawingIndex !== null && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        const item = state.drawingItems[state.selectedDrawingIndex];
        if (item) {
          event.preventDefault();
          const step = event.shiftKey ? 20 : 4;
          const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
          const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
          pushDrawingHistory();
          translateDrawingItem(item, dx, dy);
          redrawDrawingCanvas();
        }
      }
    }
  });
  els.uploadEditorQuestionBtn.addEventListener("click", uploadEditorQuestion);

  els.drawingModal.querySelectorAll("[data-tool]").forEach((button) => {
    button.addEventListener("click", () => setDrawingTool(button.dataset.tool));
  });
  els.drawingModal.querySelectorAll("[data-draw-color]").forEach((button) => {
    button.addEventListener("click", () => {
      state.drawingColor = button.dataset.drawColor;
      els.drawingModal.querySelectorAll("[data-draw-color]").forEach((item) => item.classList.toggle("active", item === button));
      if (state.selectedDrawingIndex !== null && state.drawingItems[state.selectedDrawingIndex]) {
        pushDrawingHistory();
        state.drawingItems[state.selectedDrawingIndex].color = state.drawingColor;
        redrawDrawingCanvas();
      }
    });
  });
  els.drawingModal.querySelectorAll("[data-draw-width]").forEach((button) => {
    button.addEventListener("click", () => {
      state.drawingWidth = Number(button.dataset.drawWidth) || 2.5;
      els.drawingModal.querySelectorAll("[data-draw-width]").forEach((item) => item.classList.toggle("active", item === button));
      if (state.selectedDrawingIndex !== null && state.drawingItems[state.selectedDrawingIndex]) {
        pushDrawingHistory();
        state.drawingItems[state.selectedDrawingIndex].width = state.drawingWidth;
        redrawDrawingCanvas();
      }
    });
  });
  els.drawingDashedToggle.addEventListener("click", () => {
    state.drawingDashed = !state.drawingDashed;
    els.drawingDashedToggle.classList.toggle("active", state.drawingDashed);
    els.drawingDashedToggle.setAttribute("aria-pressed", String(state.drawingDashed));
    if (state.selectedDrawingIndex !== null && state.drawingItems[state.selectedDrawingIndex]) {
      pushDrawingHistory();
      state.drawingItems[state.selectedDrawingIndex].dashed = state.drawingDashed;
      redrawDrawingCanvas();
    }
  });
  els.drawingSnapToggle.addEventListener("change", () => {
    state.drawingSnap = els.drawingSnapToggle.checked;
  });
  els.drawingShowGridToggle.addEventListener("change", () => {
    state.drawingShowGrid = els.drawingShowGridToggle.checked;
    redrawDrawingCanvas();
  });
  els.drawingExportGridToggle.addEventListener("change", () => {
    state.drawingExportGrid = els.drawingExportGridToggle.checked;
  });
  els.drawingUndoBtn.addEventListener("click", undoDrawing);
  els.drawingRedoBtn.addEventListener("click", redoDrawing);
  els.drawingDuplicateBtn.addEventListener("click", duplicateSelectedDrawingItem);
  els.drawingDeleteSelectedBtn.addEventListener("click", deleteSelectedDrawingItem);
  els.drawingClearBtn.addEventListener("click", clearDrawing);
  els.drawingTextPopover.querySelectorAll("[data-draw-chip]").forEach((button) => {
    button.addEventListener("click", () => {
      els.drawingTextInput.value += button.dataset.drawChip;
      els.drawingTextInput.focus();
    });
  });
  els.confirmDrawingTextBtn.addEventListener("click", commitDrawingText);
  els.cancelDrawingTextBtn.addEventListener("click", closeDrawingTextPopover);
  els.drawingTextInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitDrawingText();
    }
  });
  els.moreDrawingBtn.addEventListener("click", () => els.moreDrawingModal.classList.remove("hidden"));
  els.closeMoreDrawingBtn.addEventListener("click", () => els.moreDrawingModal.classList.add("hidden"));
  els.closeDrawingBtn.addEventListener("click", () => closeModal(els.drawingModal));
  els.cancelDrawingFooterBtn.addEventListener("click", () => closeModal(els.drawingModal));
  els.insertDrawingBtn.addEventListener("click", insertDrawingIntoEditor);
  els.drawingCanvas.addEventListener("pointerdown", startDrawing);
  els.drawingCanvas.addEventListener("pointermove", moveDrawing);
  els.drawingCanvas.addEventListener("pointerup", finishDrawing);
  els.drawingCanvas.addEventListener("pointercancel", finishDrawing);
  els.drawingCanvas.addEventListener("dblclick", handleDrawingDoubleClick);

  els.closeDocumentBtn.addEventListener("click", () => closeModal(els.documentModal));
  els.docZoomOutBtn.addEventListener("click", () => setDocumentZoom(state.docZoom - 0.1));
  els.docZoomFitBtn.addEventListener("click", fitDocumentZoom);
  els.docZoomInBtn.addEventListener("click", () => setDocumentZoom(state.docZoom + 0.1));
  els.downloadDocBtn.addEventListener("click", downloadDocumentPdf);
  els.sideDownloadBtn.addEventListener("click", downloadDocumentPdf);
  els.sideEmailBtn.addEventListener("click", openEmailShareModal);
  els.sidePdfEmailBtn.addEventListener("click", sharePdfByEmail);
  els.emailShareBtn.addEventListener("click", shareDocumentByEmail);
  els.emailAppBtn.addEventListener("click", openMailClient);
  $("#docGroupSelect").addEventListener("change", async (event) => {
    state.documentGroup = event.target.value;
    await refreshDocumentPreview();
  });
  $(".doc-preview").addEventListener("scroll", updateDocumentPageSummary);

  els.questionGrid.addEventListener("pointerdown", startQuestionMove);
  els.questionGrid.addEventListener("touchmove", (event) => {
    if (questionMove?.active) event.preventDefault();
  }, { passive: false });
  els.questionGrid.addEventListener("contextmenu", (event) => {
    if (event.target.closest(".question-card") && !event.target.closest("input,textarea")) event.preventDefault();
  });
  els.questionGrid.addEventListener("dragstart", (event) => event.preventDefault());
  window.addEventListener("pointermove", moveQuestionPointer);
  window.addEventListener("pointerup", finishQuestionMove);
  window.addEventListener("pointercancel", finishQuestionMove);
  els.questionGrid.addEventListener("dragover", handleQuestionDragOver);
  els.questionGrid.addEventListener("drop", handleQuestionDrop);
  els.questionGrid.addEventListener("dragend", clearQuestionDragState);
  $(".work-area").addEventListener("dragover", (event) => event.preventDefault());
  $(".work-area").addEventListener("drop", handleDrop);

  const inspectorPanel = $(".left-panel.studio-inspector");
  inspectorPanel?.addEventListener("input", scheduleWorkspaceAutoSave);
  inspectorPanel?.addEventListener("change", scheduleWorkspaceAutoSave);
  window.addEventListener("pagehide", () => {
    if (workspaceAutoSaveReady && workspaceSaveTimer) void persistWorkspaceDraftNow();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && workspaceAutoSaveReady && workspaceSaveTimer) {
      void persistWorkspaceDraftNow();
    }
  });
}

function applyExamMode() {
  const basicPanelVisible = els.advancedPanel.classList.contains("hidden");
  els.modeTabs.forEach((button) => button.classList.toggle("active", basicPanelVisible && button.dataset.examKind === state.examKind));
  const isWritten = state.examKind === "written";
  const isSheet = state.examKind === "sheet";

  els.writtenType.classList.toggle("hidden", !isWritten);
  els.customExamTitle.classList.toggle("hidden", !isWritten || els.writtenType.value !== "custom");
  els.descriptionField.classList.toggle("hidden", isWritten);
  els.teacherOption.classList.toggle("hidden", isSheet);
  els.teacherName.classList.toggle("hidden", isSheet || !els.includeTeacher.checked);
  els.answerKeyOption.classList.remove("hidden");
  els.groupName.disabled = isSheet;
  els.groupName.style.opacity = isSheet ? "0.62" : "1";
  scheduleWorkspaceAutoSave();
}

function showAdvancedPanel() {
  els.basicPanel.classList.add("hidden");
  els.advancedPanel.classList.remove("hidden");
  els.advancedToggleBtn.classList.add("active");
  els.advancedToggleBtn.setAttribute("aria-pressed", "true");
  els.modeTabs.forEach((button) => button.classList.remove("active"));
}

function showBasicPanel() {
  els.advancedPanel.classList.add("hidden");
  els.basicPanel.classList.remove("hidden");
  els.advancedToggleBtn.classList.remove("active");
  els.advancedToggleBtn.setAttribute("aria-pressed", "false");
  els.modeTabs.forEach((button) => button.classList.toggle("active", button.dataset.examKind === state.examKind));
}

async function handleMediaFiles(event) {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) return;
  const { pdfFiles, images } = splitMediaFiles(files);
  if (pdfFiles.length) await loadPdfFiles(pdfFiles, true);
  if (images.length) await addImageFiles(images);
  event.target.value = "";
}

async function handleCropStartFiles(event) {
  const files = Array.from(event.target.files || []);
  if (files.length) await handleCropSourceFiles(files);
  event.target.value = "";
}

async function handleCropStartDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  els.cropStartDrop.classList.remove("drag-over");
  const files = Array.from(event.dataTransfer?.files || []);
  if (files.length) await handleCropSourceFiles(files);
}

async function handleCropSourceFiles(files) {
  const { pdfFiles, images } = splitMediaFiles(files);
  if (!pdfFiles.length && !images.length) {
    showToast("PDF veya görsel dosya seç");
    return;
  }
  closeModal(els.cropStartModal);
  await loadCropSources([...pdfFiles, ...images]);
}

async function handleDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  const files = Array.from(event.dataTransfer?.files || []);
  if (files.length) {
    await handleMediaFileList(files);
  }
}

async function handleMediaFileList(files) {
  const { pdfFiles, images } = splitMediaFiles(files);
  if (pdfFiles.length) await loadPdfFiles(pdfFiles, true);
  if (images.length) await addImageFiles(images);
}

function splitMediaFiles(files) {
  const list = Array.from(files || []);
  return {
    pdfFiles: list.filter((file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")),
    images: list.filter((file) => file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(file.name)),
  };
}

async function loadPdfFiles(fileList, openAfter = true) {
  return loadCropSources(fileList, openAfter);
}

function openCropSourceDb() {
  if (!window.indexedDB) return Promise.reject(new Error("IndexedDB kullanılamıyor"));
  if (!cropSourceDbPromise) {
    cropSourceDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(cropSourceDbName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("sources", { keyPath: "id" });
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          cropSourceDbPromise = null;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Dosya deposu başka sekmede açık"));
    }).catch((error) => {
      cropSourceDbPromise = null;
      throw error;
    });
  }
  return cropSourceDbPromise;
}

async function cropSourceTransaction(mode, operation) {
  const db = await openCropSourceDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("sources", mode);
    const request = operation(transaction.objectStore("sources"));
    let result;
    request.onsuccess = () => { result = request.result; };
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function readStoredCropSources() {
  return cropSourceTransaction("readonly", (store) => store.getAll());
}

async function addCropSource(file, { id = makeId(), name = file.name, page = 1, persist = true } = {}) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(name);
  if (isPdf && !window.pdfjsLib) throw new Error("PDF görüntüleyici yüklenemedi");
  const doc = isPdf ? await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise : null;
  const image = isPdf ? null : await loadImageFromSrc(await fileToDataUrl(file));
  const pdf = {
    id,
    name,
    doc,
    image,
    page: Math.min(Math.max(page, 1), doc?.numPages || 1),
    pageCount: doc?.numPages || 1,
    persisted: !persist,
  };
  state.pdfs.push(pdf);
  state.currentPdfId = pdf.id;
  if (persist) {
    try {
      await cropSourceTransaction("readwrite", (store) => store.put({ id, name, page: pdf.page, blob: file }));
      pdf.persisted = true;
    } catch (error) {
      console.warn("Crop source could not be saved", error);
      showToast(`${name} açıldı ancak kalıcı kaydedilemedi`);
    }
  }
  return pdf;
}

async function restoreCropSources() {
  try {
    const sources = await readStoredCropSources();
    for (const source of sources) {
      try {
        await addCropSource(source.blob, { id: source.id, name: source.name, page: source.page, persist: false });
      } catch (error) {
        console.warn("Stored crop source could not be opened", source.name, error);
      }
    }
    renderPdfSelect();
  } catch (error) {
    console.warn("Crop source storage unavailable", error);
  }
}

async function loadCropSources(fileList, openAfter = true) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  for (const file of files) {
    try {
      showToast(`${file.name} açılıyor`);
      await addCropSource(file);
    } catch (error) {
      console.error(error);
      showToast(`${file.name} açılamadı`);
    }
  }

  updateBadges();
  renderPdfSelect();
  if (openAfter && state.currentPdfId) {
    openModal(els.pdfModal);
    await renderPdfPage();
  }
}

function renderPdfSelect() {
  els.pdfSelect.innerHTML = state.pdfs.map((pdf) => `<option value="${pdf.id}">${escapeHtml(pdf.name)}</option>`).join("");
  if (state.currentPdfId) els.pdfSelect.value = state.currentPdfId;
  els.deletePdfBtn.disabled = state.cropSourcesDeleting || !state.currentPdfId;
  els.deleteAllPdfsBtn.disabled = state.cropSourcesDeleting || !state.pdfs.length;
  els.pdfSelect.disabled = state.cropSourcesDeleting;
  els.pdfModalInput.disabled = state.cropSourcesDeleting;
}

async function deleteCurrentCropSource() {
  if (state.cropSourcesDeleting) return;
  const pdf = getCurrentPdf();
  if (!pdf || !confirm(`"${pdf.name}" kırpma aracından silinsin mi? Daha önce kırpılmış sorular kalır.`)) return;
  if (pdf.persisted) {
    try {
      await cropSourceTransaction("readwrite", (store) => store.delete(pdf.id));
    } catch (error) {
      console.error(error);
      showToast("Dosya silinemedi. Yeniden deneyin.");
      return;
    }
  }
  const index = state.pdfs.findIndex((item) => item.id === pdf.id);
  state.pdfs.splice(index, 1);
  state.currentPdfId = state.pdfs[Math.min(index, state.pdfs.length - 1)]?.id || null;
  state.cropRenderVersion++;
  clearSelection();
  renderPdfSelect();
  updateBadges();
  if (state.currentPdfId) await renderPdfPage();
  else {
    closePdfModal();
    openModal(els.cropStartModal);
  }
  showToast(`${pdf.name} silindi`);
}

async function deleteAllCropSources() {
  if (state.cropSourcesDeleting || !state.pdfs.length) return;
  if (!confirm(`Kırpma aracındaki ${state.pdfs.length} dosyanın hepsi silinsin mi? Tarayıcıda kayıtlı kopyaları da kaldırılır. Teste eklediğiniz sorular silinmez.`)) return;
  state.cropSourcesDeleting = true;
  renderPdfSelect();
  try {
    if (state.pdfs.some((source) => source.persisted)) {
      await cropSourceTransaction("readwrite", (store) => store.clear());
    }
  } catch (error) {
    console.error(error);
    showToast("Dosyalar silinemedi. Yeniden deneyin.");
    return;
  } finally {
    state.cropSourcesDeleting = false;
    renderPdfSelect();
  }
  const sources = state.pdfs;
  state.pdfs = [];
  state.currentPdfId = null;
  state.cropRenderVersion++;
  clearSelection();
  renderPdfSelect();
  updateBadges();
  closePdfModal();
  openModal(els.cropStartModal);
  showToast(`${sources.length} dosya silindi`);
  await Promise.allSettled(sources.filter((source) => source.doc).map((source) => source.doc.destroy()));
}

async function openCropTool() {
  if (!state.pdfs.length) {
    openModal(els.cropStartModal);
    return;
  }
  renderPdfSelect();
  openModal(els.pdfModal);
  await renderPdfPage();
}

function getCurrentPdf() {
  return state.pdfs.find((pdf) => pdf.id === state.currentPdfId) || null;
}

async function renderPdfPage({ preserveSelection = false } = {}) {
  const pdf = getCurrentPdf();
  if (!pdf) return;
  const version = ++state.cropRenderVersion;
  state.cropRendering = true;
  if (!preserveSelection) clearSelection();
  els.pdfViewer.setAttribute("aria-busy", "true");
  try {
    const page = pdf.doc ? await pdf.doc.getPage(pdf.page) : null;
    const nativeSize = page ? page.getViewport({ scale: 1 }) : { width: pdf.image.naturalWidth, height: pdf.image.naturalHeight };
    const fit = Math.max(0.1, (els.pdfViewer.getBoundingClientRect().width - 40) / nativeSize.width);
    const displayScale = state.cropZoom === "fit" ? fit : Number(state.cropZoom);
    const rasterScale = Math.min(Math.max(displayScale * 2, 1.5), 5000 / Math.max(nativeSize.width, nativeSize.height));
    const buffer = document.createElement("canvas");
    buffer.width = Math.ceil(nativeSize.width * rasterScale);
    buffer.height = Math.ceil(nativeSize.height * rasterScale);
    const context = buffer.getContext("2d");
    if (page) await page.render({ canvasContext: context, viewport: page.getViewport({ scale: rasterScale }) }).promise;
    else {
      context.fillStyle = "white";
      context.fillRect(0, 0, buffer.width, buffer.height);
      context.drawImage(pdf.image, 0, 0, buffer.width, buffer.height);
    }
    if (version !== state.cropRenderVersion) return;
    const oldWidth = els.pdfCanvas.width;
    const oldHeight = els.pdfCanvas.height;
    const confirmVisible = preserveSelection && !els.selectionConfirm.classList.contains("hidden");
    if (preserveSelection && state.selection && oldWidth > 0 && oldHeight > 0) {
      const xRatio = buffer.width / oldWidth;
      const yRatio = buffer.height / oldHeight;
      state.selection = {
        startX: state.selection.startX * xRatio,
        endX: state.selection.endX * xRatio,
        startY: state.selection.startY * yRatio,
        endY: state.selection.endY * yRatio,
      };
    }
    els.pdfCanvas.width = buffer.width;
    els.pdfCanvas.height = buffer.height;
    els.pdfCanvas.style.width = `${nativeSize.width * displayScale}px`;
    els.pdfCanvas.style.height = `${nativeSize.height * displayScale}px`;
    pdfCtx.drawImage(buffer, 0, 0);
    state.cropNativeSize = nativeSize;
    state.cropFitScale = fit;
    state.cropDisplayScale = displayScale;
    updateCropZoomUi();
    renderPdfPageSelect(pdf);
    renderPdfOverlays();
    if (preserveSelection && state.selection) {
      drawSelection();
      if (confirmVisible) positionSelectionConfirm(normalizedSelection());
    }
    els.prevPdfPageBtn.disabled = pdf.page === 1;
    els.nextPdfPageBtn.disabled = pdf.page === pdf.pageCount;
  } catch (error) {
    console.error(error);
    showToast("Sayfa açılamadı. Dosyayı yeniden seçin.");
  } finally {
    if (version === state.cropRenderVersion) {
      state.cropRendering = false;
      els.pdfViewer.removeAttribute("aria-busy");
    }
  }
}

function cropZoomBounds() {
  const fit = state.cropFitScale || 1;
  return { fit, min: fit * .25, max: Math.max(fit, 2, Math.min(4, fit * 6)) };
}

function updateCropZoomUi() {
  const { fit, min, max } = cropZoomBounds();
  const scale = state.cropDisplayScale || fit;
  els.pdfZoomValue.value = `${Math.round((scale / fit) * 100)}%`;
  els.pdfZoomOutBtn.disabled = scale <= min * 1.001;
  els.pdfZoomInBtn.disabled = scale >= max * .999;
}

function applyCropDisplayScale(scale, clientX, clientY, targetX = clientX, targetY = clientY) {
  if (!state.cropNativeSize) return;
  const { fit, min, max } = cropZoomBounds();
  const next = clamp(scale, min, max);
  const viewerRect = els.pdfViewer.getBoundingClientRect();
  const before = els.pdfCanvas.getBoundingClientRect();
  const anchorX = clamp((clientX - before.left) / Math.max(1, before.width), 0, 1);
  const anchorY = clamp((clientY - before.top) / Math.max(1, before.height), 0, 1);
  els.pdfCanvas.style.width = `${state.cropNativeSize.width * next}px`;
  els.pdfCanvas.style.height = `${state.cropNativeSize.height * next}px`;
  state.cropDisplayScale = next;
  state.cropZoom = Math.abs(next - fit) <= fit * .001 ? "fit" : String(next);
  els.pdfViewer.scrollLeft = els.pdfCanvasWrap.offsetLeft + els.pdfCanvas.offsetLeft + anchorX * els.pdfCanvas.offsetWidth - (targetX - viewerRect.left);
  els.pdfViewer.scrollTop = els.pdfCanvasWrap.offsetTop + els.pdfCanvas.offsetTop + anchorY * els.pdfCanvas.offsetHeight - (targetY - viewerRect.top);
  renderPdfOverlays();
  if (state.selection) {
    drawSelection();
    if (!els.selectionConfirm.classList.contains("hidden")) positionSelectionConfirm(normalizedSelection());
  }
  updateCropZoomUi();
}

async function zoomCropBy(factor) {
  if (!getCurrentPdf() || state.cropRendering) return;
  const rect = els.pdfViewer.getBoundingClientRect();
  applyCropDisplayScale(state.cropDisplayScale * factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
  await renderPdfPage({ preserveSelection: true });
}

function renderPdfPageSelect(pdf) {
  const options = Array.from({ length: pdf.pageCount }, (_, index) => {
    const page = index + 1;
    return `<option value="${page}">${page}</option>`;
  });
  els.pdfPageSelect.innerHTML = options.join("");
  els.pdfPageSelect.value = pdf.page;
}

function renderPdfOverlays() {
  const pdf = getCurrentPdf();
  if (!pdf) return;
  const pageQuestions = state.questions.filter((question) => question.pdfId === pdf.id && question.page === pdf.page);
  els.pdfOverlayLayer.innerHTML = pageQuestions
    .map((question) => {
      const box = canvasToDisplayBox(relativeToCanvasBox(question.box));
      const number = getQuestionNumber(question.id);
      const label = question.asDescription ? "Açıklama" : `${number}. Soru`;
      return `
        <div class="pdf-q-box ${question.loaded ? "" : "pending"} ${question.id === state.editingCropId ? "hidden" : ""}" style="left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px" data-id="${question.id}">
          <span class="pdf-q-label">${escapeHtml(label)}</span>
          <div class="pdf-q-actions"><button type="button" data-edit-pdf-question="${question.id}" title="Kırpmayı düzenle"><i data-lucide="pencil"></i></button><button type="button" data-delete-pdf-question="${question.id}" title="Soruyu sil"><i data-lucide="trash-2"></i></button></div>
          ${question.loaded ? `<span class="loaded-badge"><i data-lucide="check"></i>Yüklendi</span>` : ""}
        </div>
      `;
    })
    .join("");

  els.pdfOverlayLayer.querySelectorAll("[data-delete-pdf-question]").forEach((button) => {
    button.addEventListener("click", () => removeQuestion(button.dataset.deletePdfQuestion));
  });
  els.pdfOverlayLayer.querySelectorAll("[data-edit-pdf-question]").forEach((button) => {
    button.addEventListener("click", () => editPdfCrop(button.dataset.editPdfQuestion));
  });
  els.pdfQuestionTotal.textContent = `Seçilen: ${state.questions.filter((q) => q.pdfId === pdf.id).length}`;
  refreshIcons();
  scheduleWorkspaceAutoSave();
}

function setCropMode(mode) {
  if (["erase", "pen", "text"].includes(mode) && (!state.editingCropId || !normalizedSelection())) {
    showToast("Düzenlemek için sorudaki kaleme bas");
    return;
  }
  state.cropMode = mode;
  if (state.editingCropId && ["select", "erase", "pen", "text"].includes(mode)) {
    state.lastCropEditMode = mode;
    if (["erase", "pen", "text"].includes(mode)) {
      state.lastImageEditTool = mode;
    }
    saveImageEditPrefs();
  }
  if (mode !== "text") state.selectedCropText = null;
  updateCropModeUi();
  if (state.selection) {
    requestAnimationFrame(() => {
      if (!state.selection) return;
      drawSelection();
      if (!els.selectionConfirm.classList.contains("hidden")) positionSelectionConfirm(normalizedSelection());
    });
  }
}

function updateCropModeUi() {
  [els.eraseCropModeBtn, els.penCropModeBtn, els.textCropModeBtn].forEach((button) => { button.hidden = !state.editingCropId; });
  els.pdfCanvasWrap.classList.toggle("pan-mode", state.cropMode === "pan");
  const editing = state.editingCropId && ["erase", "pen", "text"].includes(state.cropMode);
  els.pdfCanvasWrap.classList.toggle("edit-mode", Boolean(editing));
  els.cropEditControls.classList.toggle("hidden", !editing);
  els.cropToolLabel.textContent = { erase: "Silgi", pen: "Kalem", text: "Metin" }[state.cropMode] || "";
  const minimum = state.cropMode === "text" ? 8 : 1;
  const maximum = state.cropMode === "pen" ? 24 : 72;
  [els.cropToolSize, els.cropToolSizeValue].forEach((input) => {
    input.min = String(minimum);
    input.max = String(maximum);
    input.value = String(state.cropToolSizes[state.cropMode] || minimum);
  });
  els.cropToolSize.parentElement.style.setProperty("--crop-progress", `${100 * ((state.cropToolSizes[state.cropMode] || minimum) - minimum) / (maximum - minimum)}%`);
  els.cropToolColorWrap.classList.toggle("hidden", state.cropMode === "erase");
  els.cropToolColor.value = state.cropToolColor;
  els.undoCropEditBtn.disabled = !state.cropEdits.length;
  els.clearCropEditsBtn.disabled = !state.cropEdits.length;
  $$("[data-crop-mode]").forEach((item) => {
    const active = item.dataset.cropMode === state.cropMode;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
}

function setCropToolSize(value) {
  if (!["erase", "pen", "text"].includes(state.cropMode)) return;
  const minimum = state.cropMode === "text" ? 8 : 1;
  const maximum = state.cropMode === "pen" ? 24 : 72;
  const size = clampImageToolSize(state.cropMode, value);
  state.cropToolSizes[state.cropMode] = size;
  els.cropToolSize.value = String(size);
  els.cropToolSizeValue.value = String(size);
  els.cropToolSize.parentElement.style.setProperty("--crop-progress", `${100 * (size - minimum) / (maximum - minimum)}%`);
  saveImageEditPrefs();
}

function addCropText() {
  const text = els.cropTextValue.value.trim();
  if (!text || !state.pendingCropTextPoint || !normalizedSelection()) return;
  const displayBox = canvasToDisplayBox(normalizedSelection());
  state.cropEdits.push({
    type: "text", text, ...state.pendingCropTextPoint,
    size: state.cropToolSizes.text / Math.max(1, displayBox.width),
    color: state.cropToolColor,
  });
  state.selectedCropText = state.cropEdits.at(-1);
  state.pendingCropTextPoint = null;
  closeModal(els.cropTextModal);
  renderCropEditPreview();
}

function startPdfSelection(event) {
  if (!getCurrentPdf() || state.cropRendering || event.target.closest("button") || event.button !== 0) return;
  event.preventDefault();
  if (event.pointerType === "touch") {
    state.cropTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    els.pdfCanvasWrap.setPointerCapture(event.pointerId);
    if (state.cropTouches.size >= 2) {
      if (state.cropGesture?.mode === "new") {
        state.selection = state.cropGesture.previousSelection;
        state.cropEdits = state.cropGesture.previousEdits;
        els.selectionBox.classList.toggle("hidden", !state.selection);
        if (state.selection) drawSelection();
        if (state.cropGesture.previousConfirmVisible && state.selection) positionSelectionConfirm(normalizedSelection());
      }
      if (state.cropEditGesture) {
        state.cropEdits.pop();
        renderCropEditPreview();
      }
      if (state.cropTextGesture?.edit) {
        Object.assign(state.cropTextGesture.edit, state.cropTextGesture.original);
        renderCropEditPreview();
      }
      state.cropGesture = null;
      state.cropEditGesture = null;
      state.cropTextGesture = null;
      state.panGesture = null;
      state.isSelecting = false;
      const [first, second] = Array.from(state.cropTouches.values());
      state.pinchGesture = {
        distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
        scale: state.cropDisplayScale,
        midpoint: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
      };
      return;
    }
    if (state.pinchGesture) return;
  }
  if (state.cropMode === "pan") {
    state.panGesture = { x: event.clientX, y: event.clientY, left: els.pdfViewer.scrollLeft, top: els.pdfViewer.scrollTop, pointerId: event.pointerId };
    els.pdfCanvasWrap.setPointerCapture(event.pointerId);
    return;
  }
  if (["erase", "pen", "text"].includes(state.cropMode)) {
    const box = normalizedSelection();
    if (!box || !event.target.closest("#selectionBox")) return;
    const point = clientToCanvasPoint(event);
    if (state.cropMode === "text") {
      const selectionPoint = canvasPointToSelectionPoint(point, box);
      const textBox = event.target.closest("[data-crop-text-index]");
      const edit = textBox ? state.cropEdits[Number(textBox.dataset.cropTextIndex)] : hitCropText(selectionPoint);
      const handle = event.target.dataset.textResize || null;
      state.selectedCropText = edit || null;
      renderCropEditPreview();
      state.cropTextGesture = edit
        ? { edit, handle, original: { x: edit.x, y: edit.y, scaleX: edit.scaleX || 1, scaleY: edit.scaleY || 1 },
          bounds: layoutCropText(els.cropEditPreview.getContext("2d"), edit, els.cropEditPreview.width, els.cropEditPreview.height),
          startPoint: selectionPoint, pointerId: event.pointerId }
        : { point: selectionPoint, pointerId: event.pointerId };
      els.pdfCanvasWrap.setPointerCapture(event.pointerId);
      return;
    }
    const displayBox = canvasToDisplayBox(box);
    const stroke = {
      type: state.cropMode,
      size: state.cropToolSizes[state.cropMode] / Math.max(1, displayBox.width),
      color: state.cropToolColor,
      points: [canvasPointToSelectionPoint(point, box)],
    };
    state.cropEdits.push(stroke);
    state.cropEditGesture = { stroke, pointerId: event.pointerId };
    els.pdfCanvasWrap.setPointerCapture(event.pointerId);
    renderCropEditPreview();
    return;
  }
  const point = clientToCanvasPoint(event);
  const resize = event.target.dataset.resize;
  const moving = event.target === els.selectionBox;
  state.cropGesture = {
    mode: resize || (moving ? "move" : "new"), point, box: normalizedSelection(), pointerId: event.pointerId,
    previousSelection: state.selection ? { ...state.selection } : null,
    previousEdits: state.cropEdits.slice(),
    previousConfirmVisible: !els.selectionConfirm.classList.contains("hidden"),
  };
  els.pdfCanvasWrap.setPointerCapture(event.pointerId);
  state.isSelecting = true;
  els.selectionConfirm.classList.add("hidden");
  if (state.cropGesture.mode === "new") {
    state.cropEdits = [];
    state.selection = {
      startX: point.x,
      startY: point.y,
      endX: point.x,
      endY: point.y,
    };
  }
  drawSelection();
}

function movePdfSelection(event) {
  if (state.cropTouches.has(event.pointerId)) {
    state.cropTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pinchGesture) {
      if (state.cropTouches.size >= 2) {
        const [first, second] = Array.from(state.cropTouches.values());
        const distance = Math.max(1, Math.hypot(first.x - second.x, first.y - second.y));
        const midpoint = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
        applyCropDisplayScale(
          state.pinchGesture.scale * distance / state.pinchGesture.distance,
          state.pinchGesture.midpoint.x,
          state.pinchGesture.midpoint.y,
          midpoint.x,
          midpoint.y,
        );
        state.pinchGesture.midpoint = midpoint;
      }
      return;
    }
  }
  if (state.cropTextGesture?.edit) {
    if (event.pointerId !== state.cropTextGesture.pointerId) return;
    const box = normalizedSelection();
    if (!box) return;
    const gesture = state.cropTextGesture;
    const point = canvasPointToSelectionPoint(clientToCanvasPoint(event), box);
    if (gesture.handle) {
      resizeCropText(gesture, point);
    } else {
      gesture.edit.x = clamp(gesture.original.x + point.x - gesture.startPoint.x, 0, 1);
      gesture.edit.y = clamp(gesture.original.y + point.y - gesture.startPoint.y, 0, 1);
    }
    renderCropEditPreview();
    return;
  }
  if (state.cropEditGesture) {
    if (event.pointerId !== state.cropEditGesture.pointerId) return;
    const box = normalizedSelection();
    if (!box) return;
    const point = canvasPointToSelectionPoint(clientToCanvasPoint(event), box);
    const points = state.cropEditGesture.stroke.points;
    const last = points[points.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 0.002) points.push(point);
    renderCropEditPreview();
    return;
  }
  if (state.panGesture) {
    const pan = state.panGesture;
    if (event.pointerId === pan.pointerId) {
      els.pdfViewer.scrollLeft = pan.left + pan.x - event.clientX;
      els.pdfViewer.scrollTop = pan.top + pan.y - event.clientY;
    }
    return;
  }
  if (!state.isSelecting || !state.selection) return;
  const point = clientToCanvasPoint(event);
  const gesture = state.cropGesture;
  if (event.pointerId !== gesture.pointerId) return;
  if (gesture.mode === "move") {
    const x = clamp(gesture.box.x + point.x - gesture.point.x, 0, els.pdfCanvas.width - gesture.box.width);
    const y = clamp(gesture.box.y + point.y - gesture.point.y, 0, els.pdfCanvas.height - gesture.box.height);
    state.selection = { startX: x, startY: y, endX: x + gesture.box.width, endY: y + gesture.box.height };
  } else if (gesture.mode !== "new") {
    const b = gesture.box;
    state.selection = {
      startX: gesture.mode.includes("w") ? Math.min(point.x, b.x + b.width - 12) : b.x,
      endX: gesture.mode.includes("e") ? Math.max(point.x, b.x + 12) : b.x + b.width,
      startY: gesture.mode.includes("n") ? Math.min(point.y, b.y + b.height - 12) : b.y,
      endY: gesture.mode.includes("s") ? Math.max(point.y, b.y + 12) : b.y + b.height,
    };
  } else {
    state.selection.endX = point.x;
    state.selection.endY = point.y;
  }
  drawSelection();
}

function finishPdfSelection(event) {
  if (state.cropTouches.has(event?.pointerId)) {
    state.cropTouches.delete(event.pointerId);
    if (els.pdfCanvasWrap.hasPointerCapture(event.pointerId)) els.pdfCanvasWrap.releasePointerCapture(event.pointerId);
    if (state.pinchGesture) {
      if (state.cropTouches.size < 2) {
        const remaining = state.cropTouches.entries().next().value;
        state.pinchGesture = null;
        if (remaining) {
          const [pointerId, point] = remaining;
          state.panGesture = { x: point.x, y: point.y, left: els.pdfViewer.scrollLeft, top: els.pdfViewer.scrollTop, pointerId };
        }
        void renderPdfPage({ preserveSelection: true });
      }
      return;
    }
  }
  if (state.cropEditGesture) {
    if (event?.pointerId != null && event.pointerId !== state.cropEditGesture.pointerId) return;
    if (event?.type === "pointercancel") state.cropEdits.pop();
    if (els.pdfCanvasWrap.hasPointerCapture(state.cropEditGesture.pointerId)) els.pdfCanvasWrap.releasePointerCapture(state.cropEditGesture.pointerId);
    state.cropEditGesture = null;
    renderCropEditPreview();
    return;
  }
  if (state.cropTextGesture) {
    const gesture = state.cropTextGesture;
    if (event?.pointerId != null && event.pointerId !== gesture.pointerId) return;
    if (els.pdfCanvasWrap.hasPointerCapture(gesture.pointerId)) els.pdfCanvasWrap.releasePointerCapture(gesture.pointerId);
    if (gesture.edit && event?.type === "pointercancel") {
      Object.assign(gesture.edit, gesture.original);
      renderCropEditPreview();
    } else if (!gesture.edit && event?.type !== "pointercancel") {
      state.pendingCropTextPoint = gesture.point;
      els.cropTextValue.value = "";
      openModal(els.cropTextModal);
      els.cropTextValue.focus();
    }
    state.cropTextGesture = null;
    return;
  }
  if (state.panGesture) {
    if (els.pdfCanvasWrap.hasPointerCapture(state.panGesture.pointerId)) els.pdfCanvasWrap.releasePointerCapture(state.panGesture.pointerId);
    state.panGesture = null;
    return;
  }
  if (!state.isSelecting) return;
  if (event?.type === "pointercancel") {
    const gesture = state.cropGesture;
    state.selection = gesture.previousSelection;
    state.cropEdits = gesture.previousEdits;
    state.isSelecting = false;
    state.cropGesture = null;
    if (state.selection) drawSelection();
    else els.selectionBox.classList.add("hidden");
    return;
  }
  state.isSelecting = false;
  if (els.pdfCanvasWrap.hasPointerCapture(state.cropGesture.pointerId)) els.pdfCanvasWrap.releasePointerCapture(state.cropGesture.pointerId);
  const box = normalizedSelection();
  if (!box || box.width < 24 || box.height < 24) {
    clearSelection();
    return;
  }
  positionSelectionConfirm(box);
}

function drawSelection() {
  const box = normalizedSelection();
  if (!box) return;
  const displayBox = canvasToDisplayBox(box);
  Object.assign(els.selectionBox.style, {
    left: `${displayBox.left}px`,
    top: `${displayBox.top}px`,
    width: `${displayBox.width}px`,
    height: `${displayBox.height}px`,
  });
  els.selectionBox.classList.remove("hidden");
  renderCropEditPreview();
}

function canvasPointToSelectionPoint(point, box) {
  return {
    x: clamp((point.x - box.x) / Math.max(1, box.width), 0, 1),
    y: clamp((point.y - box.y) / Math.max(1, box.height), 0, 1),
  };
}

function renderCropEditPreview() {
  const box = normalizedSelection();
  if (!box || els.selectionBox.classList.contains("hidden")) {
    els.cropEditPreview.width = 1;
    els.cropEditPreview.height = 1;
    els.cropTextBoxes.replaceChildren();
    return;
  }
  const displayBox = canvasToDisplayBox(box);
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(displayBox.width * ratio));
  const height = Math.max(1, Math.round(displayBox.height * ratio));
  if (els.cropEditPreview.width !== width || els.cropEditPreview.height !== height) {
    els.cropEditPreview.width = width;
    els.cropEditPreview.height = height;
  }
  const context = els.cropEditPreview.getContext("2d");
  context.clearRect(0, 0, width, height);
  drawCropEdits(context, state.cropEdits, width, height);
  els.cropTextBoxes.replaceChildren();
  if (state.cropMode === "text") state.cropEdits.forEach((edit, index) => {
    if (edit.type !== "text") return;
    const bounds = layoutCropText(context, edit, width, height);
    const textBox = document.createElement("div");
    textBox.className = `crop-text-box${edit === state.selectedCropText ? " selected" : ""}`;
    textBox.dataset.cropTextIndex = String(index);
    textBox.style.left = `${bounds.x / ratio}px`;
    textBox.style.top = `${bounds.y / ratio}px`;
    textBox.style.width = `${Math.max(bounds.width, bounds.fontSize / 2) / ratio}px`;
    textBox.style.height = `${bounds.height / ratio}px`;
    textBox.setAttribute("aria-label", `Metni taşı: ${edit.text}`);
    if (edit === state.selectedCropText) ["nw", "n", "ne", "e", "se", "s", "sw", "w"].forEach((handle) => {
      const grip = document.createElement("span");
      grip.dataset.textResize = handle;
      grip.title = "Metni boyutlandır";
      textBox.append(grip);
    });
    els.cropTextBoxes.append(textBox);
  });
  els.undoCropEditBtn.disabled = !state.cropEdits.length;
  els.clearCropEditsBtn.disabled = !state.cropEdits.length;
}

function layoutCropText(context, edit, width, height) {
  const fontSize = Math.max(1, Number(edit.size) * width);
  context.font = `${fontSize}px Arial, sans-serif`;
  const x = Number(edit.x) * width;
  const startY = Number(edit.y) * height;
  const availableWidth = Math.max(1, (width - x) / (Number(edit.scaleX) || 1));
  const rows = [];
  let y = startY;
  String(edit.text || "").split("\n").forEach((line) => {
    let row = "";
    line.split(/\s+/).forEach((word) => {
      const next = row ? `${row} ${word}` : word;
      if (row && context.measureText(next).width > availableWidth) {
        rows.push({ text: row, y });
        y += fontSize * 1.25;
        row = word;
      } else row = next;
    });
    rows.push({ text: row, y });
    y += fontSize * 1.25;
  });
  const scaleX = Number(edit.scaleX) || 1;
  const scaleY = Number(edit.scaleY) || 1;
  const baseWidth = Math.max(0, ...rows.map((row) => context.measureText(row.text).width));
  const baseHeight = y - startY;
  return { x, y: startY, width: baseWidth * scaleX, height: baseHeight * scaleY, baseWidth, baseHeight, scaleX, scaleY, fontSize, rows };
}

function resizeCropText(gesture, point) {
  const width = els.cropEditPreview.width;
  const height = els.cropEditPreview.height;
  const dx = (point.x - gesture.startPoint.x) * width;
  const dy = (point.y - gesture.startPoint.y) * height;
  const { handle, bounds, original, edit } = gesture;
  const minWidth = Math.max(8, bounds.fontSize / 2);
  const minHeight = Math.max(8, bounds.fontSize / 2);
  if (handle.includes("e") || handle.includes("w")) {
    const fromWest = handle.includes("w");
    const nextWidth = clamp(bounds.width + (fromWest ? -dx : dx), minWidth, width);
    edit.scaleX = nextWidth / Math.max(1, bounds.baseWidth);
    if (fromWest) edit.x = clamp(original.x + (bounds.width - nextWidth) / width, 0, 1);
  }
  if (handle.includes("n") || handle.includes("s")) {
    const fromNorth = handle.includes("n");
    const nextHeight = clamp(bounds.height + (fromNorth ? -dy : dy), minHeight, height);
    edit.scaleY = nextHeight / Math.max(1, bounds.baseHeight);
    if (fromNorth) edit.y = clamp(original.y + (bounds.height - nextHeight) / height, 0, 1);
  }
}

function hitCropText(point) {
  const width = els.cropEditPreview.width;
  const height = els.cropEditPreview.height;
  const context = els.cropEditPreview.getContext("2d");
  return [...state.cropEdits].reverse().find((edit) => {
    if (edit.type !== "text") return false;
    const bounds = layoutCropText(context, edit, width, height);
    const padding = Math.max(6, bounds.fontSize * .2);
    const x = point.x * width;
    const y = point.y * height;
    return x >= bounds.x - padding && x <= bounds.x + Math.max(bounds.width, bounds.fontSize / 2) + padding
      && y >= bounds.y - padding && y <= bounds.y + bounds.height + padding;
  }) || null;
}

function drawCropEdits(context, edits, width, height) {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  const orderedEdits = [...edits.filter((edit) => edit.type !== "text"), ...edits.filter((edit) => edit.type === "text")];
  orderedEdits.forEach((edit) => {
    if (edit.type === "text") {
      context.fillStyle = edit.color || "#17283b";
      context.textBaseline = "top";
      const layout = layoutCropText(context, edit, width, height);
      context.save();
      context.translate(layout.x, layout.y);
      context.scale(layout.scaleX, layout.scaleY);
      layout.rows.forEach((row) => context.fillText(row.text, 0, row.y - layout.y));
      context.restore();
      return;
    }
    const points = Array.isArray(edit.points) ? edit.points : [];
    if (!points.length) return;
    const lineWidth = Math.max(1, Number(edit.size || 0.05) * width);
    context.strokeStyle = edit.type === "pen" ? edit.color || "#17283b" : "#fff";
    context.fillStyle = context.strokeStyle;
    context.lineWidth = lineWidth;
    if (points.length === 1) {
      context.beginPath();
      context.arc(points[0].x * width, points[0].y * height, lineWidth / 2, 0, Math.PI * 2);
      context.fill();
      return;
    }
    context.beginPath();
    context.moveTo(points[0].x * width, points[0].y * height);
    points.slice(1).forEach((point) => context.lineTo(point.x * width, point.y * height));
    context.stroke();
  });
  context.restore();
}

function positionSelectionConfirm(box) {
  if (state.cropGesture?.mode === "new" && !state.editingCropId) state.selectedAnswer = "";
  $$(".answer-picks button").forEach((button) => button.classList.toggle("active", state.selectedAnswer === button.dataset.answer));
  const displayBox = canvasToDisplayBox(box);
  els.selectionConfirm.classList.remove("hidden");
  const width = els.selectionConfirm.offsetWidth;
  const height = els.selectionConfirm.offsetHeight;
  const minLeft = els.pdfViewer.scrollLeft + 4;
  const maxLeft = Math.max(minLeft, minLeft + els.pdfViewer.clientWidth - width - 8);
  const maxTop = Math.min(els.pdfCanvasWrap.offsetHeight - height - 4, els.pdfViewer.scrollTop + els.pdfViewer.clientHeight - height - 4);
  Object.assign(els.selectionConfirm.style, {
    left: `${clamp(displayBox.left + (displayBox.width - width) / 2, minLeft, maxLeft)}px`,
    top: `${clamp(displayBox.top + displayBox.height + 8, els.pdfViewer.scrollTop + 4, maxTop)}px`,
  });
  els.selectionConfirm.classList.remove("hidden");
}

function clientToCanvasPoint(event) {
  const rect = els.pdfCanvas.getBoundingClientRect();
  const scaleX = els.pdfCanvas.width / Math.max(1, rect.width);
  const scaleY = els.pdfCanvas.height / Math.max(1, rect.height);
  return {
    x: clamp((event.clientX - rect.left) * scaleX, 0, els.pdfCanvas.width),
    y: clamp((event.clientY - rect.top) * scaleY, 0, els.pdfCanvas.height),
  };
}

function canvasToDisplayBox(box) {
  const rect = els.pdfCanvas.getBoundingClientRect();
  const scaleX = rect.width / Math.max(1, els.pdfCanvas.width);
  const scaleY = rect.height / Math.max(1, els.pdfCanvas.height);
  return {
    left: els.pdfCanvas.offsetLeft + box.x * scaleX,
    top: els.pdfCanvas.offsetTop + box.y * scaleY,
    width: box.width * scaleX,
    height: box.height * scaleY,
  };
}

function normalizedSelection() {
  if (!state.selection) return null;
  const x = Math.min(state.selection.startX, state.selection.endX);
  const y = Math.min(state.selection.startY, state.selection.endY);
  const width = Math.abs(state.selection.startX - state.selection.endX);
  const height = Math.abs(state.selection.startY - state.selection.endY);
  return { x, y, width, height };
}

function confirmPdfCrop() {
  const pdf = getCurrentPdf();
  const box = normalizedSelection();
  if (!pdf || !box) return;

  const crop = cropCanvas(els.pdfCanvas, box);
  applyCropEdits(crop, state.cropEdits);
  const trimmed = state.cropTrim ? trimCanvas(crop) : crop;
  const existing = findQuestion(state.editingCropId);
  const imageEdits = existing?.imageEdits || [];
  const imageBaseSrc = imageEdits.length ? trimmed.toDataURL("image/png") : undefined;
  applyCropEdits(trimmed, imageEdits);
  const question = {
    id: existing?.id || makeId(),
    kind: "image",
    src: trimmed.toDataURL("image/png"),
    source: pdf.name,
    answer: state.selectedAnswer || "",
    loaded: false,
    expanded: false,
    asDescription: false,
    bottomGap: 0,
    customGap: false,
    pdfId: pdf.id,
    page: pdf.page,
    box: canvasToRelativeBox(box),
    cropEdits: structuredClone(state.cropEdits),
    imageBaseSrc,
    imageEdits: structuredClone(imageEdits),
    createdAt: new Date().toISOString(),
    ...existing,
    src: trimmed.toDataURL("image/png"),
    answer: state.selectedAnswer || "",
    box: canvasToRelativeBox(box),
    cropEdits: structuredClone(state.cropEdits),
    imageBaseSrc,
    imageEdits: structuredClone(imageEdits),
  };
  if (existing) Object.assign(existing, question);
  else state.questions.push(question);
  clearSelection();
  renderPdfOverlays();
  renderQuestionGrid();
  updateBadges();
}

function editPdfCrop(id) {
  const question = findQuestion(id);
  if (!question || state.cropRendering) return;
  state.editingCropId = id;
  const box = relativeToCanvasBox(question.box);
  state.selection = { startX: box.x, startY: box.y, endX: box.x + box.width, endY: box.y + box.height };
  state.cropGesture = null;
  state.cropEdits = structuredClone(question.cropEdits || (question.erasureStrokes || []).map((stroke) => ({ ...stroke, type: "erase" })));
  state.selectedCropText = null;
  state.selectedAnswer = question.answer || "";
  state.cropMode = ["select", "erase", "pen", "text"].includes(state.lastCropEditMode) ? state.lastCropEditMode : "select";
  updateCropModeUi();
  renderPdfOverlays();
  drawSelection();
  positionSelectionConfirm(box);
}

function cropCanvas(canvas, box) {
  const output = document.createElement("canvas");
  output.width = Math.max(1, Math.floor(box.width));
  output.height = Math.max(1, Math.floor(box.height));
  output.getContext("2d").drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, output.width, output.height);
  return output;
}

function applyCropEdits(canvas, edits) {
  if (!Array.isArray(edits) || !edits.length) return canvas;
  drawCropEdits(canvas.getContext("2d"), edits, canvas.width, canvas.height);
  return canvas;
}

function bindQuestionImageEditor() {
  $$('[data-image-mode]').forEach((button) => button.addEventListener('click', () => {
    if (!state.imageEditor) return;
    const mode = button.dataset.imageMode;
    state.imageEditor.mode = mode;
    state.imageEditor.selectedText = null;
    if (["erase", "pen", "text"].includes(mode)) {
      state.lastImageEditTool = mode;
      state.lastCropEditMode = mode;
      saveImageEditPrefs();
    }
    updateQuestionImageEditor();
  }));
  els.questionImageSize.addEventListener('input', () => {
    if (!state.imageEditor) return;
    const mode = state.imageEditor.mode;
    const size = clampImageToolSize(mode, els.questionImageSize.value);
    state.imageEditor.sizes[mode] = size;
    if (["erase", "pen", "text"].includes(mode)) {
      state.cropToolSizes[mode] = size;
      saveImageEditPrefs();
    }
    els.questionImageSize.value = String(size);
    els.questionImageSizeValue.textContent = String(size);
  });
  els.questionImageColor.addEventListener('input', () => {
    if (!state.imageEditor) return;
    state.imageEditor.color = els.questionImageColor.value;
    state.cropToolColor = els.questionImageColor.value;
    saveImageEditPrefs();
  });
  els.undoQuestionImageBtn.addEventListener('click', () => {
    if (!state.imageEditor) return;
    state.imageEditor.edits.pop();
    state.imageEditor.selectedText = null;
    drawQuestionImageEditor();
  });
  els.clearQuestionImageBtn.addEventListener('click', () => {
    if (!state.imageEditor) return;
    state.imageEditor.edits = [];
    state.imageEditor.selectedText = null;
    drawQuestionImageEditor();
  });
  els.questionImageCanvas.addEventListener('pointerdown', startQuestionImageGesture);
  els.questionImageCanvas.addEventListener('pointermove', moveQuestionImageGesture);
  els.questionImageCanvas.addEventListener('pointerup', finishQuestionImageGesture);
  els.questionImageCanvas.addEventListener('pointercancel', finishQuestionImageGesture);
  $('#addQuestionImageTextBtn').addEventListener('click', () => {
    const editor = state.imageEditor;
    const text = els.questionImageText.value.trim();
    if (!editor || !editor.textPoint || !text) return;
    editor.edits.push({ type: 'text', text, ...editor.textPoint, size: editor.sizes.text / els.questionImageCanvas.getBoundingClientRect().width, color: editor.color });
    editor.textPoint = null;
    els.questionImageTextPanel.classList.add('hidden');
    drawQuestionImageEditor();
  });
  $('#cancelQuestionImageTextBtn').addEventListener('click', () => els.questionImageTextPanel.classList.add('hidden'));
  $('#closeQuestionImageBtn').addEventListener('click', closeQuestionImageEditor);
  $('#cancelQuestionImageBtn').addEventListener('click', closeQuestionImageEditor);
  $('#saveQuestionImageBtn').addEventListener('click', saveQuestionImageEditor);
}

async function openQuestionImageEditor(question) {
  if (question.kind !== 'image') return;
  const source = new Image();
  source.src = question.imageBaseSrc || question.src;
  try {
    await source.decode();
  } catch {
    showToast('Görsel açılamadı');
    return;
  }
  state.imageEditor = {
    questionId: question.id,
    baseSrc: source.src,
    source,
    edits: structuredClone(question.imageEdits || []),
    mode: ["erase", "pen", "text"].includes(state.lastImageEditTool) ? state.lastImageEditTool : "pen",
    sizes: {
      erase: clampImageToolSize("erase", state.cropToolSizes.erase),
      pen: clampImageToolSize("pen", state.cropToolSizes.pen),
      text: clampImageToolSize("text", state.cropToolSizes.text),
    },
    color: state.cropToolColor || "#17283b",
    gesture: null,
    selectedText: null,
    textPoint: null,
  };
  els.questionImageCanvas.width = source.naturalWidth;
  els.questionImageCanvas.height = source.naturalHeight;
  els.questionImageTextPanel.classList.add('hidden');
  openModal(els.questionImageModal);
  updateQuestionImageEditor();
}

function closeQuestionImageEditor() {
  state.imageEditor = null;
  closeModal(els.questionImageModal);
}

function updateQuestionImageEditor() {
  const editor = state.imageEditor;
  if (!editor) return;
  $$('[data-image-mode]').forEach((button) => {
    const active = button.dataset.imageMode === editor.mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  els.questionImageSize.min = editor.mode === 'text' ? '8' : '1';
  els.questionImageSize.max = editor.mode === 'pen' ? '24' : '72';
  els.questionImageSize.value = String(editor.sizes[editor.mode]);
  els.questionImageSizeValue.textContent = els.questionImageSize.value;
  els.questionImageColorWrap.classList.toggle('hidden', editor.mode === 'erase');
  els.questionImageColor.value = editor.color;
  drawQuestionImageEditor();
}

function drawQuestionImageEditor() {
  const editor = state.imageEditor;
  if (!editor) return;
  const canvas = els.questionImageCanvas;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(editor.source, 0, 0);
  drawCropEdits(context, editor.edits, canvas.width, canvas.height);
  if (editor.selectedText && editor.edits.includes(editor.selectedText)) {
    const bounds = layoutCropText(context, editor.selectedText, canvas.width, canvas.height);
    context.save();
    context.strokeStyle = '#2563eb';
    context.lineWidth = Math.max(1, canvas.width / Math.max(200, canvas.getBoundingClientRect().width));
    context.setLineDash([5, 4]);
    context.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
    context.setLineDash([]);
    const grip = Math.max(3, 3 * canvas.width / Math.max(1, canvas.getBoundingClientRect().width));
    imageTextHandles(bounds).forEach(({ x, y }) => {
      context.fillStyle = '#fff';
      context.fillRect(x - grip, y - grip, grip * 2, grip * 2);
      context.strokeRect(x - grip, y - grip, grip * 2, grip * 2);
    });
    context.restore();
  }
  els.undoQuestionImageBtn.disabled = !editor.edits.length;
  els.clearQuestionImageBtn.disabled = !editor.edits.length;
}

function questionImagePoint(event) {
  const rect = els.questionImageCanvas.getBoundingClientRect();
  return { x: clamp((event.clientX - rect.left) / rect.width, 0, 1), y: clamp((event.clientY - rect.top) / rect.height, 0, 1) };
}

function imageTextHandles(box) {
  const left = box.x;
  const right = box.x + box.width;
  const top = box.y;
  const bottom = box.y + box.height;
  const middleX = (left + right) / 2;
  const middleY = (top + bottom) / 2;
  return [
    { handle: 'nw', x: left, y: top }, { handle: 'n', x: middleX, y: top }, { handle: 'ne', x: right, y: top },
    { handle: 'e', x: right, y: middleY }, { handle: 'se', x: right, y: bottom }, { handle: 's', x: middleX, y: bottom },
    { handle: 'sw', x: left, y: bottom }, { handle: 'w', x: left, y: middleY },
  ];
}

function hitQuestionImageText(point, editor) {
  const canvas = els.questionImageCanvas;
  const context = canvas.getContext('2d');
  return [...editor.edits].reverse().find((edit) => {
    if (edit.type !== 'text') return false;
    const box = layoutCropText(context, edit, canvas.width, canvas.height);
    const pad = 8 * canvas.width / Math.max(1, canvas.getBoundingClientRect().width);
    return point.x * canvas.width >= box.x - pad && point.x * canvas.width <= box.x + box.width + pad
      && point.y * canvas.height >= box.y - pad && point.y * canvas.height <= box.y + box.height + pad;
  });
}

function startQuestionImageGesture(event) {
  const editor = state.imageEditor;
  if (!editor || event.button !== 0) return;
  const point = questionImagePoint(event);
  if (editor.mode === 'text') {
    const canvas = els.questionImageCanvas;
    const context = canvas.getContext('2d');
    if (editor.selectedText) {
      const box = layoutCropText(context, editor.selectedText, canvas.width, canvas.height);
      const pad = 9 * canvas.width / Math.max(1, canvas.getBoundingClientRect().width);
      const grip = imageTextHandles(box).find(({ x, y }) => Math.abs(point.x * canvas.width - x) <= pad && Math.abs(point.y * canvas.height - y) <= pad);
      if (grip) {
        editor.gesture = { pointerId: event.pointerId, start: point, original: structuredClone(editor.selectedText), bounds: box, handle: grip.handle, edit: editor.selectedText };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
    }
    const hit = hitQuestionImageText(point, editor);
    if (hit) {
      editor.selectedText = hit;
      editor.gesture = { pointerId: event.pointerId, start: point, origin: { x: hit.x, y: hit.y }, edit: hit };
      canvas.setPointerCapture(event.pointerId);
      drawQuestionImageEditor();
      return;
    }
    editor.selectedText = null;
    editor.textPoint = point;
    els.questionImageText.value = '';
    els.questionImageTextPanel.classList.remove('hidden');
    els.questionImageText.focus();
    drawQuestionImageEditor();
    return;
  }
  const stroke = { type: editor.mode, points: [point], size: editor.sizes[editor.mode] / els.questionImageCanvas.getBoundingClientRect().width, color: editor.color };
  editor.edits.push(stroke);
  editor.gesture = { pointerId: event.pointerId, edit: stroke };
  els.questionImageCanvas.setPointerCapture(event.pointerId);
  drawQuestionImageEditor();
}

function moveQuestionImageGesture(event) {
  const editor = state.imageEditor;
  const gesture = editor?.gesture;
  if (!editor) return;
  if (!gesture || gesture.pointerId !== event.pointerId) {
    if (editor.mode === 'text') els.questionImageCanvas.style.cursor = hitQuestionImageText(questionImagePoint(event), editor) ? 'move' : 'crosshair';
    return;
  }
  const point = questionImagePoint(event);
  if (gesture.handle) {
    const canvas = els.questionImageCanvas;
    const dx = (point.x - gesture.start.x) * canvas.width;
    const dy = (point.y - gesture.start.y) * canvas.height;
    const { handle, bounds, original, edit } = gesture;
    if (handle.includes('e') || handle.includes('w')) {
      const fromWest = handle.includes('w');
      const width = clamp(bounds.width + (fromWest ? -dx : dx), Math.max(8, bounds.fontSize / 2), canvas.width);
      edit.scaleX = width / Math.max(1, bounds.baseWidth);
      if (fromWest) edit.x = clamp(original.x + (bounds.width - width) / canvas.width, 0, 1);
    }
    if (handle.includes('n') || handle.includes('s')) {
      const fromNorth = handle.includes('n');
      const height = clamp(bounds.height + (fromNorth ? -dy : dy), Math.max(8, bounds.fontSize / 2), canvas.height);
      edit.scaleY = height / Math.max(1, bounds.baseHeight);
      if (fromNorth) edit.y = clamp(original.y + (bounds.height - height) / canvas.height, 0, 1);
    }
  } else if (gesture.start) {
    gesture.edit.x = clamp(gesture.origin.x + point.x - gesture.start.x, 0, 1);
    gesture.edit.y = clamp(gesture.origin.y + point.y - gesture.start.y, 0, 1);
  } else gesture.edit.points.push(point);
  drawQuestionImageEditor();
}

function finishQuestionImageGesture(event) {
  const editor = state.imageEditor;
  if (!editor?.gesture || editor.gesture.pointerId !== event.pointerId) return;
  if (event.type === 'pointercancel' && !editor.gesture.start) editor.edits.pop();
  editor.gesture = null;
  drawQuestionImageEditor();
}

function saveQuestionImageEditor() {
  const editor = state.imageEditor;
  const question = editor && findQuestion(editor.questionId);
  if (!question) return;
  const canvas = els.questionImageCanvas;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(editor.source, 0, 0);
  drawCropEdits(context, editor.edits, canvas.width, canvas.height);
  question.imageBaseSrc = editor.edits.length ? editor.baseSrc : undefined;
  question.imageEdits = editor.edits.length ? structuredClone(editor.edits) : undefined;
  question.src = editor.edits.length ? canvas.toDataURL('image/png') : editor.baseSrc;
  closeQuestionImageEditor();
  renderQuestionGrid();
  showToast('Görsel güncellendi');
}

function trimCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let top = height;
  let bottom = 0;
  let left = width;
  let right = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const a = data[index + 3];
      if (a > 10 && (r < 246 || g < 246 || b < 246)) {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }

  if (right <= left || bottom <= top) return canvas;
  const pad = 5;
  left = Math.max(0, left - pad);
  top = Math.max(0, top - pad);
  right = Math.min(width - 1, right + pad);
  bottom = Math.min(height - 1, bottom + pad);

  const trimmed = document.createElement("canvas");
  trimmed.width = right - left + 1;
  trimmed.height = bottom - top + 1;
  trimmed.getContext("2d").drawImage(canvas, left, top, trimmed.width, trimmed.height, 0, 0, trimmed.width, trimmed.height);
  return trimmed;
}

function clearSelection(resetMode = true) {
  const pointerId = state.panGesture?.pointerId ?? state.cropGesture?.pointerId ?? state.cropEditGesture?.pointerId ?? state.cropTextGesture?.pointerId;
  if (pointerId != null && els.pdfCanvasWrap.hasPointerCapture(pointerId)) els.pdfCanvasWrap.releasePointerCapture(pointerId);
  for (const id of state.cropTouches.keys()) {
    if (els.pdfCanvasWrap.hasPointerCapture(id)) els.pdfCanvasWrap.releasePointerCapture(id);
  }
  state.cropTouches.clear();
  state.pinchGesture = null;
  state.panGesture = null;
  state.selection = null;
  state.cropEdits = [];
  state.cropEditGesture = null;
  state.cropTextGesture = null;
  state.selectedCropText = null;
  state.pendingCropTextPoint = null;
  state.isSelecting = false;
  const wasEditing = state.editingCropId;
  state.editingCropId = null;
  state.cropGesture = null;
  els.selectionBox.classList.add("hidden");
  els.selectionConfirm.classList.add("hidden");
  if (resetMode && ["erase", "pen", "text"].includes(state.cropMode)) state.cropMode = "select";
  updateCropModeUi();
  if (wasEditing) renderPdfOverlays();
}

async function changePdfPage(delta) {
  const pdf = getCurrentPdf();
  if (!pdf) return;
  pdf.page = clamp(pdf.page + delta, 1, pdf.pageCount);
  els.pdfViewer.scrollTop = 0;
  await renderPdfPage();
}

async function setPdfPage(page) {
  const pdf = getCurrentPdf();
  if (!pdf) return;
  pdf.page = clamp(page, 1, pdf.pageCount);
  els.pdfViewer.scrollTop = 0;
  await renderPdfPage();
}

function markPdfQuestionsLoaded() {
  const pdf = getCurrentPdf();
  if (!pdf) return;
  state.questions
    .filter((question) => question.pdfId === pdf.id)
    .forEach((question) => {
      question.loaded = true;
    });
  renderPdfOverlays();
  renderQuestionGrid();
  updateBadges();
  showToast(`${state.questions.filter((q) => q.pdfId === pdf.id).length} öğe yüklendi`);
}

function closePdfModal() {
  closeModal(els.pdfModal);
  renderQuestionGrid();
}

async function addImageFiles(files) {
  for (const file of files) {
    const src = await fileToDataUrl(file);
    state.questions.push({
      id: makeId(),
      kind: "image",
      src,
      source: file.name || "Fotoğraf",
      answer: "",
      loaded: true,
      expanded: false,
      asDescription: false,
      bottomGap: 0,
      customGap: false,
      createdAt: new Date().toISOString(),
    });
  }
  renderQuestionGrid();
  updateBadges();
  showToast(`${files.length} görsel eklendi`);
}

async function importImagesAsQuestions(event) {
  const files = Array.from(event.target.files || []);
  if (state.imageTarget === "editor") {
    for (const file of files) {
      const src = await fileToDataUrl(file);
      insertEditorHtml(`<img src="${src}" class="editor-drawing-img" alt="Eklenen görsel" />`);
    }
    state.imageTarget = "question";
  } else {
    await addImageFiles(files);
  }
  event.target.value = "";
}

function normalizeWorkspaceState() {
  state.questions.forEach((question) => {
    if (question.customGap == null) question.customGap = false;
    if (question.answer == null) question.answer = "";
    if (!Array.isArray(question.erasureStrokes)) question.erasureStrokes = [];
    if (!Array.isArray(question.cropEdits)) {
      question.cropEdits = question.erasureStrokes.map((stroke) => ({ ...stroke, type: "erase" }));
    }
  });
  state.selectedQuestionIds = new Set([...state.selectedQuestionIds].filter((id) => state.questions.some((q) => q.id === id && q.loaded !== false)));
  ensureSections();
}

function ensureSections() {
  const sections = Array.isArray(state.sections) ? state.sections : [];
  const byStart = new Map();
  sections.forEach((section) => {
    const start = clamp(Math.floor(Number(section.start) || 0), 0, Math.max(0, state.questions.length - 1));
    if (!byStart.has(start)) {
      byStart.set(start, {
        id: section.id || makeId(),
        start,
        title: section.title || "",
        resetNumbering: Boolean(section.resetNumbering),
        newPage: Boolean(section.newPage),
      });
    }
  });
  if (!byStart.has(0)) {
    byStart.set(0, { id: "default-section", start: 0, title: "", resetNumbering: false, newPage: false });
  }
  state.sections = Array.from(byStart.values()).sort((a, b) => a.start - b.start);
}

function getQuestionSections(questions = state.questions) {
  ensureSections();
  return state.sections.map((section, index) => {
    const next = state.sections[index + 1];
    const end = next ? next.start : questions.length;
    return {
      section,
      sectionIndex: index,
      start: section.start,
      end,
      questions: questions.slice(section.start, end),
      nextSection: next || null,
    };
  });
}

function shouldShowSections() {
  return state.sections.length > 1 || state.sections.some((section) => section.title.trim());
}

function getQuestionNumberMap(questions = state.questions, includePending = true) {
  ensureSections();
  const map = new Map();
  let sectionIndex = 0;
  let totalNumber = 0;
  let sectionNumber = 0;
  for (let index = 0; index < questions.length; index += 1) {
    if (state.sections[sectionIndex + 1]?.start === index) {
      sectionIndex += 1;
      sectionNumber = 0;
    }
    const question = questions[index];
    if (question.asDescription || (!includePending && question.loaded === false)) continue;
    totalNumber += 1;
    sectionNumber += 1;
    const section = state.sections[sectionIndex] || state.sections[0];
    const automaticNumber = section?.resetNumbering ? sectionNumber : totalNumber;
    map.set(question.id, question.customNumber || String(automaticNumber));
  }
  return map;
}

function getQuestionGap(question) {
  if (question.customGap && Number.isFinite(Number(question.bottomGap))) return Number(question.bottomGap);
  return Number(state.settings.globalGap) || 0;
}

function isInspectorInUpperView() {
  const inspector = document.querySelector(".left-panel.studio-inspector");
  if (!inspector) return false;
  const rect = inspector.getBoundingClientRect();
  return rect.top <= window.innerHeight * 0.45;
}

function updateDockJumpDirection() {
  if (!els.dockSettingsJumpBtn || !els.dockSettingsJumpText) return;
  const inSettings = isInspectorInUpperView();
  els.dockSettingsJumpBtn.classList.toggle("is-up", inSettings);
  els.dockSettingsJumpText.textContent = inSettings ? "Sorular" : "Ayarlar";
  const label = inSettings ? "Sorulara çık" : "Test adı ve sınav ayarlarına in";
  els.dockSettingsJumpBtn.title = label;
  els.dockSettingsJumpBtn.setAttribute("aria-label", label);
}

function handleDockSettingsJump() {
  const inSettings = isInspectorInUpperView();
  const target = inSettings
    ? document.querySelector(".work-area")
    : document.querySelector(".left-panel.studio-inspector");
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(updateDockJumpDirection, 350);
}

function renderQuestionGrid() {
  normalizeWorkspaceState();
  const count = state.questions.filter((q) => q.loaded !== false).length;
  els.emptyState.classList.toggle("hidden", count > 0);
  els.floatingDock.classList.toggle("hidden", count === 0);
  document.body.classList.toggle("has-questions", count > 0);
  els.loadedCountText.textContent = `${count} öğe yüklendi`;
  const numberMap = getQuestionNumberMap(state.questions, false);
  if (shouldShowSections()) {
    els.questionGrid.classList.add("sectioned");
    els.questionGrid.innerHTML = getQuestionSections()
      .map((sectionInfo) => renderQuestionSection(sectionInfo, numberMap))
      .join("");
  } else {
    els.questionGrid.classList.remove("sectioned");
    els.questionGrid.innerHTML = state.questions.map((question, index) => renderQuestionCard(question, index, numberMap)).join("");
  }

  els.questionGrid.querySelectorAll("[data-answer]").forEach((button) => {
    button.addEventListener("click", () => {
      const question = findQuestion(button.closest(".question-card").dataset.id);
      if (!question) return;
      question.answer = question.answer === button.dataset.answer ? "" : button.dataset.answer;
      renderQuestionGrid();
    });
  });

  els.questionGrid.querySelectorAll("[data-question-number]").forEach((input) => {
    input.addEventListener("change", () => {
      const question = findQuestion(input.closest(".question-card").dataset.id);
      if (!question) return;
      const value = input.value.trim();
      if (value) question.customNumber = value;
      else delete question.customNumber;
      renderQuestionGrid();
    });
  });

  els.questionGrid.querySelectorAll("[data-section-title]").forEach((input) => {
    input.addEventListener("change", () => {
      const section = state.sections.find((item) => item.id === input.closest(".question-section").dataset.sectionId);
      if (!section) return;
      section.title = input.value.trim();
      renderQuestionGrid();
    });
  });

  els.questionGrid.querySelectorAll("[data-section-action]").forEach((button) => {
    button.addEventListener("click", () => handleSectionAction(button));
  });

  els.questionGrid.querySelectorAll("[data-card-action]").forEach((button) => {
    button.addEventListener("click", () => handleCardAction(button));
  });
  els.questionGrid.querySelectorAll(".manual-question-thumb").forEach((thumb) => {
    thumb.addEventListener("dblclick", () => {
      const question = findQuestion(thumb.closest(".question-card")?.dataset.id);
      if (question && question.kind === "manual") openManualQuestionEditor(question);
    });
  });
  els.questionGrid.querySelectorAll("[data-select-question]").forEach((input) => {
    input.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleQuestionSelection(input.closest(".question-card").dataset.id, event.shiftKey, input.checked);
    });
  });

  updateQuestionSelection();
  updateDockJumpDirection();
  refreshIcons();
  scheduleWorkspaceAutoSave();
}

function renderQuestionSection(sectionInfo, numberMap) {
  const { section, questions, start, sectionIndex, nextSection } = sectionInfo;
  const title = escapeHtml(section.title || "");
  const canRemove = section.start > 0;
  const editStart = section.start > 0 ? section.start : nextSection?.start;
  return `
    <section class="question-section" data-section-id="${section.id}" data-section-start="${section.start}" data-edit-start="${editStart ?? ""}">
      <header class="section-header">
        <input data-section-title type="text" value="${title}" placeholder="Bölüm adı" />
        <button type="button" data-section-action="edit" title="Bölümü düzenle"><i data-lucide="settings"></i></button>
        ${canRemove ? `<button type="button" data-section-action="remove" title="Bölüm ayrımını kaldır"><i data-lucide="x-circle"></i></button>` : ""}
      </header>
      <div class="section-question-grid">
        ${questions.map((question, offset) => renderQuestionCard(question, start + offset, numberMap)).join("")}
      </div>
    </section>
  `;
}

function renderQuestionCard(question, index, numberMap = getQuestionNumberMap()) {
  if (question.loaded === false) return "";
  const number = numberMap.get(question.id) || "";
  const cardTitle = question.asDescription
    ? `<h3 class="description-title">Açıklama</h3>`
    : `<h3 class="question-title"><input data-question-number type="text" value="${escapeHtml(number)}" title="Soru numarasını değiştir" /><span>Soru</span></h3>`;
  const content =
    question.kind === "manual"
      ? `<div class="manual-question-thumb">${question.html}</div>`
      : `<img class="question-thumb" src="${question.src}" alt="${number}. soru" draggable="false" />`;
  const canMovePrevious = index > 0;
  const canMoveNext = index < state.questions.length - 1;
  return `
    <article class="question-card ${question.expanded ? "wide-print" : ""} ${question.asDescription ? "is-description" : ""} ${state.moveArmedQuestionId === question.id ? "is-move-armed" : ""}" data-id="${question.id}" data-index="${index}" aria-label="${escapeHtml(number ? `${number}. soru` : "Açıklama")}" style="--question-gap:${getQuestionGap(question)}mm">
      <input class="question-select" data-select-question type="checkbox" aria-label="${escapeHtml(number ? `${number}. soruyu seç` : "Açıklamayı seç")}" ${state.selectedQuestionIds.has(question.id) ? "checked" : ""} />
      <div class="card-header-bar">
        <span class="card-drag-handle" data-drag-handle role="button" tabindex="0" title="Taşımak için dokun veya sürükle" aria-label="Soruyu taşı"><i data-lucide="move"></i></span>
        ${cardTitle}
        ${getQuestionHeightPercent(question) !== 100 ? `<span class="question-height-badge"><i data-lucide="move-vertical"></i>%${getQuestionHeightPercent(question)}</span>` : ""}
        <div class="card-top-tools">
          <button type="button" data-card-action="move-previous" title="Önceki sıraya taşı" aria-label="Önceki sıraya taşı" ${canMovePrevious ? "" : "disabled"}><i data-lucide="arrow-left"></i></button>
          <button type="button" data-card-action="move-next" title="Sonraki sıraya taşı" aria-label="Sonraki sıraya taşı" ${canMoveNext ? "" : "disabled"}><i data-lucide="arrow-right"></i></button>
          <button type="button" data-card-action="preview" title="Önizle"><i data-lucide="search"></i></button>
          <button type="button" data-card-action="delete" title="Sil"><i data-lucide="x"></i></button>
        </div>
      </div>
      <div class="card-tools">
        <button type="button" data-card-action="split" title="Testi bu sorudan itibaren ayır"><i data-lucide="separator-horizontal"></i></button>
        <button type="button" class="${question.expanded ? "active" : ""}" data-card-action="expand" title="${question.expanded ? "Kağıtta geniş basılacak" : "Soruyu Genişlet"}"><i data-lucide="move-horizontal"></i></button>
        <button type="button" class="${question.asDescription ? "active" : ""}" data-card-action="description" title="${question.asDescription ? "Açıklama olarak basılacak" : "Açıklama olarak ekle"}"><i data-lucide="message-square"></i></button>
        <button type="button" class="gap-tool ${question.customGap ? "active" : ""}" data-card-action="gap" title="Soru altına boşluk ekle"><i data-lucide="chevron-up"></i><i data-lucide="chevron-down"></i></button>
        <button type="button" class="${getQuestionHeightPercent(question) !== 100 ? "active" : ""}" data-card-action="height" title="Soru yüksekliği" aria-label="Soru yüksekliği"><i data-lucide="move-vertical"></i></button>
        ${question.kind === "image" ? `<button type="button" data-card-action="edit-image" title="Görseli düzenle" aria-label="Görseli düzenle"><i data-lucide="pencil"></i></button>` : ""}
        ${question.kind === "manual" ? `<button type="button" data-card-action="edit-manual" title="Soruyu düzenle" aria-label="Soruyu düzenle"><i data-lucide="pencil"></i></button>` : ""}
      </div>
      <div class="card-thumb-wrap">
        ${content}
        <div class="card-armed-badge" aria-hidden="true"><span>Basılı tutup sürükle</span></div>
        <div class="card-drag-badge" aria-hidden="true"><i data-lucide="move"></i><span>Taşınıyor</span></div>
      </div>
      ${question.asDescription ? "" : `<div class="answer-row">
        ${["A", "B", "C", "D", "E"].map((answer) => `<button type="button" class="${question.answer === answer ? "active" : ""}" data-answer="${answer}">${answer}</button>`).join("")}
      </div>`}
    </article>
  `;
}

function handleCardAction(button) {
  const card = button.closest(".question-card");
  const index = Number(card.dataset.index);
  const question = findQuestion(card.dataset.id) || state.questions[index];
  if (!question) return;

  const action = button.dataset.cardAction;
  if (action === "delete") removeQuestion(question.id);
  if (action === "preview") previewQuestion(question);
  if (action === "edit-image") openQuestionImageEditor(question);
  if (action === "edit-manual") openManualQuestionEditor(question);
  if (action === "height") openQuestionHeightModal([question.id]);
  if (action === "move-previous") moveQuestionRelative(question.id, -1);
  if (action === "move-next") moveQuestionRelative(question.id, 1);
  if (action === "expand") {
    question.expanded = !question.expanded;
    renderQuestionGrid();
  }
  if (action === "description") {
    question.asDescription = !question.asDescription;
    if (question.asDescription) {
      question.answer = "";
      delete question.customNumber;
    }
    showToast(question.asDescription ? "Açıklama olarak işaretlendi" : "Soru olarak işaretlendi");
    renderQuestionGrid();
  }
  if (action === "gap") openGapModal("question", question.id, index + 1);
  if (action === "split") openSplitModal(question.id, index);
}

function selectedQuestions() {
  return state.questions.filter((q) => q.loaded !== false && state.selectedQuestionIds.has(q.id));
}

function updateQuestionSelection() {
  const available = state.questions.filter((q) => q.loaded !== false);
  const selected = selectedQuestions();
  $("#questionSelectionBar").classList.toggle("hidden", !available.length);
  $("#questionSelectionTools").classList.toggle("hidden", !state.selectionMode);
  $("#selectionModeBtn").classList.toggle("active", state.selectionMode);
  $("#selectionModeBtn").setAttribute("aria-pressed", String(state.selectionMode));
  els.questionGrid.classList.toggle("selection-mode", state.selectionMode);
  $("#selectedQuestionCount").textContent = `${selected.length} seçili`;
  const all = $("#selectAllQuestions");
  all.checked = available.length > 0 && selected.length === available.length;
  all.indeterminate = selected.length > 0 && selected.length < available.length;
  for (const id of ["expandSelectedBtn", "collapseSelectedBtn", "heightSelectedBtn", "clearSelectionBtn"]) $("#" + id).disabled = !selected.length;
  $("#moveSelectedBtn").disabled = !selected.length || selected.length === available.length;
  els.questionGrid.querySelectorAll(".question-card").forEach((card) => {
    const checked = state.selectedQuestionIds.has(card.dataset.id);
    card.classList.toggle("is-selected", checked);
    card.querySelector("[data-select-question]").checked = checked;
  });
}

function toggleQuestionSelection(id, range = false, checked = !state.selectedQuestionIds.has(id)) {
  const available = state.questions.filter((q) => q.loaded !== false);
  const start = available.findIndex((q) => q.id === state.selectionAnchorId);
  const end = available.findIndex((q) => q.id === id);
  if (end < 0) return;
  const questions = range && start >= 0 ? available.slice(Math.min(start, end), Math.max(start, end) + 1) : [available[end]];
  questions.forEach((q) => checked ? state.selectedQuestionIds.add(q.id) : state.selectedQuestionIds.delete(q.id));
  state.selectionAnchorId = id;
  updateQuestionSelection();
}

function bindQuestionSelection() {
  $("#selectionModeBtn").addEventListener("click", () => {
    state.selectionMode = !state.selectionMode;
    if (!state.selectionMode) state.selectedQuestionIds.clear();
    updateQuestionSelection();
  });
  $("#selectAllQuestions").addEventListener("change", (event) => {
    state.selectedQuestionIds = new Set(event.target.checked ? state.questions.filter((q) => q.loaded !== false).map((q) => q.id) : []);
    updateQuestionSelection();
  });
  $("#clearSelectionBtn").addEventListener("click", () => { state.selectedQuestionIds.clear(); updateQuestionSelection(); });
  for (const [id, expanded] of [["expandSelectedBtn", true], ["collapseSelectedBtn", false]]) {
    $("#" + id).addEventListener("click", () => {
      selectedQuestions().forEach((q) => { q.expanded = expanded; });
      renderQuestionGrid();
    });
  }
  $("#heightSelectedBtn").addEventListener("click", () => openQuestionHeightModal(selectedQuestions().map((q) => q.id)));
  $("#moveSelectedBtn").addEventListener("click", () => {
    const numbers = getQuestionNumberMap(state.questions, false);
    $("#moveQuestionsTarget").innerHTML = state.questions.filter((q) => q.loaded !== false && !state.selectedQuestionIds.has(q.id))
      .map((q) => `<option value="${escapeHtml(q.id)}">${escapeHtml(numbers.has(q.id) ? `${numbers.get(q.id)}. soru` : "Açıklama")}</option>`).join("");
    openModal($("#moveQuestionsModal"));
  });
  $("#applyMoveQuestionsBtn").addEventListener("click", () => {
    reorderQuestions(selectedQuestions().map((q) => q.id), $("#moveQuestionsTarget").value, $("#moveQuestionsPosition").value === "after");
    closeModal($("#moveQuestionsModal"));
  });
}

function getQuestionHeightPercent(question) {
  const value = Number(question?.printHeightPercent);
  return Number.isFinite(value) && value > 0 ? clamp(value, 25, 200) : 100;
}

async function openQuestionHeightModal(ids) {
  state.heightQuestionIds = ids.filter((id) => findQuestion(id));
  const question = findQuestion(state.heightQuestionIds[0]);
  if (!question) return;
  const number = getQuestionNumberMap().get(question.id);
  $("#questionHeightTarget").textContent = ids.length > 1 ? `${ids.length} seçili soru` : number ? `${number}. soru` : "Açıklama";
  const content = $("#questionHeightPreviewContent");
  content.innerHTML = question.kind === "image" ? `<img src="${question.src}" alt="Soru önizlemesi" />` : question.html;
  openModal($("#questionHeightModal"));
  updateQuestionHeightPreview(getQuestionHeightPercent(question));
  await Promise.all([...content.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
  updateQuestionHeightPreview($("#questionHeightRange").value);
}

function updateQuestionHeightPreview(value) {
  const percent = clamp(Math.round(Number(value) || 100), 25, 200);
  $("#questionHeightRange").value = percent;
  $("#questionHeightValue").value = percent;
  const content = $("#questionHeightPreviewContent");
  content.style.transform = `scaleY(${percent / 100})`;
  $("#questionHeightPreviewBox").style.height = `${content.offsetHeight * percent / 100}px`;
}

function applyQuestionHeight() {
  const percent = clamp(Math.round(Number($("#questionHeightValue").value) || 100), 25, 200);
  state.heightQuestionIds.forEach((id) => {
    const question = findQuestion(id);
    if (question) question.printHeightPercent = percent;
  });
  closeModal($("#questionHeightModal"));
  renderQuestionGrid();
}

function moveQuestionRelative(id, direction) {
  const sourceIndex = state.questions.findIndex((question) => question.id === id);
  const target = state.questions[sourceIndex + direction];
  if (sourceIndex < 0 || !target) return;
  reorderQuestion(id, target.id, direction > 0);
}

function reorderQuestion(sourceId, targetId, placeAfter = false) {
  return reorderQuestions([sourceId], targetId, placeAfter);
}

function reorderQuestions(sourceIds, targetId, placeAfter = false) {
  const selected = new Set(sourceIds);
  const movingIds = state.questions.filter((q) => selected.has(q.id)).map((q) => q.id);
  if (!movingIds.length || !targetId || selected.has(targetId)) return false;
  ensureSections();
  const questionById = new Map(state.questions.map((question) => [question.id, question]));
  const blocks = getQuestionSections().map(({ section, questions }) => ({
    section: { ...section },
    ids: questions.map((question) => question.id),
  }));
  const targetBlock = blocks.find((block) => block.ids.includes(targetId));
  if (!targetBlock) return false;

  blocks.forEach((block) => { block.ids = block.ids.filter((id) => !selected.has(id)); });
  const targetIndex = targetBlock.ids.indexOf(targetId);
  targetBlock.ids.splice(targetIndex + (placeAfter ? 1 : 0), 0, ...movingIds);

  const populated = blocks.filter((block) => block.ids.length);
  let start = 0;
  populated.forEach((block) => {
    block.section.start = start;
    start += block.ids.length;
  });
  state.questions = populated.flatMap((block) => block.ids.map((id) => questionById.get(id)).filter(Boolean));
  state.sections = populated.map((block) => block.section);
  state.moveArmedQuestionId = null;
  ensureSections();
  renderQuestionGrid();
  showToast(movingIds.length > 1 ? `${movingIds.length} soru taşındı` : "Soru yeni sırasına taşındı");
  return true;
}

function setMoveArmedQuestion(id) {
  state.moveArmedQuestionId = id || null;
  els.questionGrid?.querySelectorAll(".question-card").forEach((card) => {
    const armed = Boolean(state.moveArmedQuestionId) && (
      card.dataset.id === state.moveArmedQuestionId ||
      (state.selectedQuestionIds.has(state.moveArmedQuestionId) && state.selectedQuestionIds.has(card.dataset.id))
    );
    card.classList.toggle("is-move-armed", armed);
  });
}

function activateQuestionDrag(move, clientX, clientY) {
  if (!move) return;
  clearTimeout(move.holdTimer);
  move.holdTimer = null;
  if (!move.active) {
    move.active = true;
    try { navigator.vibrate?.(16); } catch {}
  }
  state.draggedQuestionId = move.card.dataset.id;
  els.questionGrid.querySelectorAll(".question-card").forEach((card) =>
    card.classList.toggle("is-dragging", move.ids.includes(card.dataset.id))
  );
  updateQuestionDragGhost(move, clientX, clientY);
}

let questionMove = null;

function updateQuestionDragGhost(move, clientX, clientY) {
  let ghost = document.getElementById("questionDragGhost");
  if (!ghost) {
    ghost = document.createElement("div");
    ghost.id = "questionDragGhost";
    ghost.className = "question-drag-ghost";
    const num = getQuestionNumber(move.card.dataset.id);
    const label = move.ids.length > 1
      ? `${move.ids.length} soru taşınıyor`
      : `${num ? `${num}. Soru` : "Açıklama"} taşınıyor`;
    const thumbImg = move.card.querySelector(".question-thumb");
    const previewHtml = thumbImg
      ? `<img src="${thumbImg.src}" alt="" />`
      : `<div class="ghost-text-preview">${escapeHtml((move.card.querySelector(".manual-question-thumb")?.textContent || "").trim().slice(0, 60) || "Soru")}</div>`;
    ghost.innerHTML = `<span class="ghost-move-pill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>${escapeHtml(label)}</span>${previewHtml}`;
    document.body.appendChild(ghost);
  }
  ghost.style.left = `${clientX}px`;
  ghost.style.top = `${clientY}px`;
}

function startQuestionMove(event) {
  const card = event.target.closest(".question-card");
  if (!card || event.button !== 0 || !event.isPrimary || event.target.closest("button,input,select,textarea,a,label")) return;
  const fromHandle = Boolean(event.target.closest("[data-drag-handle]"));
  const wasArmed = Boolean(state.moveArmedQuestionId) && (
    card.dataset.id === state.moveArmedQuestionId ||
    (state.selectedQuestionIds.has(state.moveArmedQuestionId) && state.selectedQuestionIds.has(card.dataset.id))
  );
  if (state.moveArmedQuestionId && !wasArmed && !fromHandle) {
    setMoveArmedQuestion(null);
  }
  const ids = state.selectedQuestionIds.has(card.dataset.id) ? selectedQuestions().map((q) => q.id) : [card.dataset.id];
  const move = {
    pointerId: event.pointerId,
    card,
    ids,
    x: event.clientX,
    y: event.clientY,
    lastX: event.clientX,
    lastY: event.clientY,
    shiftKey: event.shiftKey,
    pointerType: event.pointerType || "mouse",
    fromHandle,
    wasArmed,
    holdActivated: false,
    holdTimer: null,
    active: false,
    target: null,
  };
  questionMove = move;
  if (fromHandle || wasArmed) {
    event.preventDefault();
    try { els.questionGrid.setPointerCapture?.(event.pointerId); } catch {}
    if (wasArmed) {
      move.holdTimer = setTimeout(() => {
        if (questionMove !== move || move.active) return;
        activateQuestionDrag(move, move.lastX, move.lastY);
      }, 160);
    }
  } else if (move.pointerType === "touch") {
    move.holdTimer = setTimeout(() => {
      if (questionMove !== move || move.active) return;
      move.holdActivated = true;
      try { els.questionGrid.setPointerCapture?.(move.pointerId); } catch {}
      activateQuestionDrag(move, move.lastX, move.lastY);
    }, 280);
  } else {
    try { els.questionGrid.setPointerCapture?.(event.pointerId); } catch {}
  }
}

function moveQuestionPointer(event) {
  const move = questionMove;
  if (!move || move.pointerId !== event.pointerId) return;
  move.lastX = event.clientX;
  move.lastY = event.clientY;
  const dist = Math.hypot(event.clientX - move.x, event.clientY - move.y);
  if (move.pointerType === "touch" && !move.fromHandle && !move.wasArmed && !move.holdActivated) {
    if (dist > 8) {
      clearTimeout(move.holdTimer);
      move.holdTimer = null;
      questionMove = null;
    }
    return;
  }
  if (!move.active && dist < 6) return;
  activateQuestionDrag(move, event.clientX, event.clientY);
  event.preventDefault();
  const area = $(".work-area");
  const viewport = area.getBoundingClientRect();
  if (window.innerWidth <= 980) {
    if (event.clientY < 70) window.scrollBy(0, -16);
    else if (event.clientY > window.innerHeight - 95) window.scrollBy(0, 16);
  } else {
    if (event.clientY < viewport.top + 50) area.scrollTop -= 18;
    if (event.clientY > viewport.bottom - 50) area.scrollTop += 18;
  }
  const cards = [...els.questionGrid.querySelectorAll(".question-card")].filter(card => !move.ids.includes(card.dataset.id));
  let nearest = null;
  let distance = Infinity;
  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    const dx = Math.max(rect.left - event.clientX, 0, event.clientX - rect.right);
    const dy = Math.max(rect.top - event.clientY, 0, event.clientY - rect.bottom);
    const next = Math.hypot(dx, dy);
    if (next < distance) { distance = next; nearest = card; }
  }
  els.questionGrid.querySelectorAll(".drop-before,.drop-after").forEach(card => card.classList.remove("drop-before", "drop-after"));
  move.target = nearest;
  if (nearest) {
    const rect = nearest.getBoundingClientRect();
    move.after = window.innerWidth <= 340
      ? event.clientY > rect.top + rect.height / 2
      : event.clientY > rect.bottom || (event.clientY >= rect.top && event.clientX > rect.left + rect.width / 2);
    nearest.classList.add(move.after ? "drop-after" : "drop-before");
  }
}

function finishQuestionMove(event) {
  const move = questionMove;
  if (!move || move.pointerId !== event.pointerId) return;
  clearTimeout(move.holdTimer);
  move.holdTimer = null;
  questionMove = null;
  if (els.questionGrid.hasPointerCapture?.(event.pointerId)) els.questionGrid.releasePointerCapture(event.pointerId);
  clearQuestionDragState();
  if (event.type === "pointercancel") return;
  if (move.active) {
    setMoveArmedQuestion(null);
    if (move.target) reorderQuestions(move.ids, move.target.dataset.id, move.after);
  } else if (move.fromHandle) {
    const nextArmed = move.wasArmed ? null : move.card.dataset.id;
    setMoveArmedQuestion(nextArmed);
    if (nextArmed) showToast("Soru taşımaya hazır: basılı tutup sürükleyin");
  } else if (state.selectionMode) {
    toggleQuestionSelection(move.card.dataset.id, move.shiftKey);
  }
}

function handleQuestionDragOver(event) {
  event.preventDefault();
  if (!state.draggedQuestionId) return;
  const card = event.target.closest(".question-card");
  if (!card || card.dataset.id === state.draggedQuestionId) return;
  event.stopPropagation();
  els.questionGrid.querySelectorAll(".drop-before,.drop-after").forEach((item) => item.classList.remove("drop-before", "drop-after"));
  const rect = card.getBoundingClientRect();
  const placeAfter = Math.abs(event.clientY - (rect.top + rect.height / 2)) > rect.height * 0.28
    ? event.clientY > rect.top + rect.height / 2
    : event.clientX > rect.left + rect.width / 2;
  card.classList.add(placeAfter ? "drop-after" : "drop-before");
  card.dataset.dropAfter = String(placeAfter);
  event.dataTransfer.dropEffect = "move";
}

function handleQuestionDrop(event) {
  if (!state.draggedQuestionId) {
    handleDrop(event);
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const sourceId = state.draggedQuestionId;
  const card = event.target.closest(".question-card");
  const targetId = card?.dataset.id;
  const placeAfter = card?.dataset.dropAfter === "true";
  clearQuestionDragState();
  if (targetId) reorderQuestion(sourceId, targetId, placeAfter);
}

function clearQuestionDragState() {
  state.draggedQuestionId = null;
  document.getElementById("questionDragGhost")?.remove();
  els.questionGrid.querySelectorAll(".is-dragging,.drop-before,.drop-after").forEach((item) => {
    item.classList.remove("is-dragging", "drop-before", "drop-after");
    delete item.dataset.dropAfter;
  });
}

function previewQuestion(question) {
  if (question.kind === "manual") {
    const canvas = htmlQuestionToCanvas(question.html);
    els.previewImage.src = canvas.toDataURL("image/png");
  } else {
    els.previewImage.src = question.src;
  }
  openModal(els.imagePreviewModal);
}

function removeQuestion(id) {
  if (state.moveArmedQuestionId === id) state.moveArmedQuestionId = null;
  const removedIndex = state.questions.findIndex((question) => question.id === id);
  state.questions = state.questions.filter((question) => question.id !== id);
  if (removedIndex >= 0) {
    state.sections = state.sections
      .map((section) => {
        if (section.start > removedIndex) return { ...section, start: section.start - 1 };
        return section;
      })
      .filter((section) => section.start === 0 || section.start < state.questions.length);
    ensureSections();
  }
  renderQuestionGrid();
  renderPdfOverlays();
  updateBadges();
}

function clearAllQuestions() {
  state.moveArmedQuestionId = null;
  state.questions = [];
  state.sections = [{ id: "default-section", start: 0, title: "", resetNumbering: false, newPage: false }];
  renderQuestionGrid();
  renderPdfOverlays();
  updateBadges();
  showToast("Tüm sorular kaldırıldı");
}

function openGapModal(target, questionId = null, number = 1) {
  state.gapTarget = target;
  state.gapQuestionId = questionId;
  const question = findQuestion(questionId);
  const current = target === "question" && question?.customGap ? Number(question.bottomGap) : Number(state.settings.globalGap) || 35;
  const presetValues = ["15", "20", "25", "30", "35", "40", "45", "50", "55"];
  const currentText = String(current);
  els.gapSelect.value = presetValues.includes(currentText) ? currentText : "custom";
  els.gapCustomValue.value = Number.isFinite(current) ? current : 35;
  els.gapFirstNo.textContent = `${number}.`;
  els.gapSecondNo.textContent = `${number + 1}.`;
  updateGapCustomState();
  openModal(els.gapModal);
}

function updateGapCustomState() {
  const isCustom = els.gapSelect.value === "custom";
  els.gapCustomWrap.classList.toggle("hidden", !isCustom);
  const value = isCustom ? Number(els.gapCustomValue.value) || 0 : Number(els.gapSelect.value);
  els.gapValueLabel.textContent = `${clamp(value, 0, 120)} mm`;
}

function applyGapModal() {
  let value = els.gapSelect.value === "custom" ? Number(els.gapCustomValue.value) : Number(els.gapSelect.value);
  if (!Number.isFinite(value)) value = 35;
  value = clamp(value, 0, 120);
  if (state.gapTarget === "question") {
    const question = findQuestion(state.gapQuestionId);
    if (question) {
      question.bottomGap = value;
      question.customGap = true;
    }
  } else {
    state.settings.globalGap = value;
    els.questionGapToggle.checked = value > 0;
  }
  closeGapModal();
  renderQuestionGrid();
}

function closeGapModal() {
  closeModal(els.gapModal);
  if (state.gapTarget === "global" && state.settings.globalGap === 0) {
    els.questionGapToggle.checked = false;
  }
}

function openSplitModal(questionId = null, forcedStart = null) {
  ensureSections();
  const questionIndex = questionId ? state.questions.findIndex((question) => question.id === questionId) : -1;
  const forcedIndex = Number(forcedStart);
  const splitIndex = Number.isFinite(forcedIndex) ? Math.trunc(forcedIndex) : questionIndex;
  if (!canSplitAtIndex(splitIndex)) {
    showToast("Testi ayırmak için bu sorudan önce ve sonra soru olmalı");
    return;
  }

  const beforeSection = getSectionBeforeStart(splitIndex);
  let afterSection = state.sections.find((section) => section.start === splitIndex);
  state.splitQuestionId = questionId;
  state.splitIndex = splitIndex;

  els.splitBeforeName.value = beforeSection?.title || "";
  els.splitAfterName.value = afterSection?.title || "";
  els.splitBeforeRange.textContent = getRangeLabel(beforeSection?.start || 0, splitIndex);
  els.splitAfterRange.textContent = getRangeLabel(splitIndex, getNextSectionStart(splitIndex));
  els.splitResetNumber.checked = Boolean(afterSection?.resetNumbering);
  els.splitNewPage.checked = Boolean(afterSection?.newPage);
  openModal(els.splitModal);
  setTimeout(() => els.splitBeforeName.focus(), 30);
}

function applySplitModal() {
  ensureSections();
  const splitIndex = Number(state.splitIndex);
  if (!canSplitAtIndex(splitIndex)) {
    closeModal(els.splitModal);
    return;
  }

  const beforeSection = getSectionBeforeStart(splitIndex);
  if (beforeSection) beforeSection.title = els.splitBeforeName.value.trim();

  let afterSection = state.sections.find((section) => section.start === splitIndex);
  if (!afterSection) {
    afterSection = { id: makeId(), start: splitIndex, title: "", resetNumbering: false, newPage: false };
    state.sections.push(afterSection);
  }
  afterSection.title = els.splitAfterName.value.trim();
  afterSection.resetNumbering = els.splitResetNumber.checked;
  afterSection.newPage = els.splitNewPage.checked;

  ensureSections();
  closeModal(els.splitModal);
  renderQuestionGrid();
  showToast("Test bölümü güncellendi");
}

function handleSectionAction(button) {
  const sectionEl = button.closest(".question-section");
  const section = state.sections.find((item) => item.id === sectionEl.dataset.sectionId);
  if (!section) return;

  const action = button.dataset.sectionAction;
  if (action === "edit") {
    const editStart = Number(sectionEl.dataset.editStart || section.start);
    openSplitModal(null, editStart);
  }
  if (action === "remove") {
    state.sections = state.sections.filter((item) => item.id !== section.id);
    ensureSections();
    renderQuestionGrid();
    showToast("Bölüm ayrımı kaldırıldı");
  }
}

function getSectionBeforeStart(start) {
  ensureSections();
  return state.sections
    .filter((section) => section.start < start)
    .sort((a, b) => b.start - a.start)[0] || state.sections[0];
}

function getNextSectionStart(start) {
  ensureSections();
  const next = state.sections.find((section) => section.start > start);
  return next ? next.start : state.questions.length;
}

function canSplitAtIndex(splitIndex) {
  if (!Number.isInteger(splitIndex) || splitIndex <= 0 || splitIndex >= state.questions.length) return false;
  if (state.questions[splitIndex]?.asDescription) return false;
  const beforeQuestionCount = state.questions.slice(0, splitIndex).filter((question) => !question.asDescription).length;
  const afterQuestionCount = state.questions.slice(splitIndex).filter((question) => !question.asDescription).length;
  return beforeQuestionCount > 0 && afterQuestionCount > 0;
}

function getRangeLabel(start, end) {
  const realIndexes = [];
  for (let index = start; index < end; index += 1) {
    if (!state.questions[index]?.asDescription) realIndexes.push(index);
  }
  if (!realIndexes.length) return "Açıklama";
  const first = countRealQuestionsBefore(realIndexes[0]) + 1;
  const last = countRealQuestionsBefore(realIndexes[realIndexes.length - 1]) + 1;
  return `${first} - ${last}`;
}

function countRealQuestionsBefore(rawIndex) {
  return state.questions.slice(0, rawIndex).filter((question) => !question.asDescription).length;
}

function setAccentColor(color) {
  state.settings.accentColor = color;
  els.paperColor.value = color;
  document.documentElement.style.setProperty("--orange", color);
  $$("#colorSwatches .swatch[data-color]").forEach((button) => {
    button.classList.toggle("active", button.dataset.color.toLowerCase() === color.toLowerCase());
  });
  scheduleWorkspaceAutoSave();
}

function applyMarginPreset() {
  const preset = els.marginPreset.value;
  if (preset === "Dar") state.settings.margins = { top: 0.8, bottom: 0.8, left: 0.8, right: 0.8 };
  if (preset === "Normal") state.settings.margins = { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 };
  if (preset === "Geniş") state.settings.margins = { top: 2.5, bottom: 2.5, left: 2.5, right: 2.5 };
  updateMarginLabels();
}

function openMarginsModal() {
  const margins = state.settings.margins;
  els.marginTop.value = margins.top;
  els.marginBottom.value = margins.bottom;
  els.marginLeft.value = margins.left;
  els.marginRight.value = margins.right;
  openModal(els.marginsModal);
}

function saveMargins() {
  state.settings.margins = {
    top: Number(els.marginTop.value) || 0,
    bottom: Number(els.marginBottom.value) || 0,
    left: Number(els.marginLeft.value) || 0,
    right: Number(els.marginRight.value) || 0,
  };
  updateMarginLabels();
  closeModal(els.marginsModal);
  scheduleWorkspaceAutoSave();
}

function updateMarginLabels() {
  const { top, bottom, left, right } = state.settings.margins;
  els.marginTopLabel.textContent = `${formatDecimal(top)} cm`;
  els.marginBottomLabel.textContent = `${formatDecimal(bottom)} cm`;
  els.marginLeftLabel.textContent = `${formatDecimal(left)} cm`;
  els.marginRightLabel.textContent = `${formatDecimal(right)} cm`;
}

function updateWatermarkLabels() {
  els.wmOpacityLabel.textContent = `%${els.wmOpacity.value}`;
  els.wmSizeLabel.textContent = `%${els.wmSize.value}`;
  els.wmAngleLabel.textContent = `${els.wmAngle.value}°`;
}

function saveWatermark() {
  const type = $("input[name='watermarkType']:checked").value;
  const image = $("#watermarkImagePreview").getAttribute("src") || "";
  if ((type === "image" && !image) || (type === "text" && !els.watermarkText.value.trim())) {
    showToast(type === "image" ? "Filigran için bir görsel seçin" : "Filigran metnini yazın");
    return;
  }
  state.settings.watermark = {
    enabled: true,
    type,
    image,
    text: els.watermarkText.value.trim(),
    opacity: Number(els.wmOpacity.value),
    size: Number(els.wmSize.value),
    angle: Number(els.wmAngle.value),
    color: els.wmColor.value,
  };
  els.watermarkToggle.checked = true;
  closeModal(els.watermarkModal);
  scheduleWorkspaceAutoSave();
}

function openWatermarkModal() {
  const wm = state.settings.watermark;
  $("input[name='watermarkType'][value='text']").checked = wm.type !== "image";
  $("input[name='watermarkType'][value='image']").checked = wm.type === "image";
  els.watermarkText.value = wm.text;
  els.wmOpacity.value = wm.opacity;
  els.wmSize.value = Math.min(100, wm.size);
  els.wmAngle.value = wm.angle;
  els.wmColor.value = wm.color;
  if (wm.image) $("#watermarkImagePreview").src = wm.image;
  else $("#watermarkImagePreview").removeAttribute("src");
  $("#watermarkImagePreview").classList.toggle("hidden", !wm.image);
  updateWatermarkType();
  updateWatermarkLabels();
  openModal(els.watermarkModal);
}

function updateWatermarkType() {
  const isImage = $("input[name='watermarkType']:checked").value === "image";
  els.watermarkText.classList.toggle("hidden", isImage);
  $("#watermarkImageWrap").classList.toggle("hidden", !isImage);
  els.wmColor.closest("label").classList.toggle("hidden", isImage);
}

function setEditorSubmitLabel(isEditing) {
  els.uploadEditorQuestionBtn.innerHTML = isEditing
    ? '<i data-lucide="check"></i> Değişiklikleri Kaydet'
    : '<i data-lucide="cloud-upload"></i> Soruyu Çalışma Alanına Ekle';
  refreshIcons();
}

function openEditor() {
  state.editingManualQuestionId = null;
  setEditorSubmitLabel(false);
  clearSelectedEditorImage();
  closeEditorPopovers();
  openModal(els.editorModal);
  updateEditorContextBar();
  updateEditorWordStats();
  setTimeout(() => els.questionEditor.focus(), 50);
}

function openManualQuestionEditor(question) {
  state.editingManualQuestionId = question.id;
  els.questionEditor.innerHTML = question.html || "";
  els.editorQuestionType.value = question.asDescription ? "Açıklama" : question.expanded ? "Geniş" : "Normal";
  setEditorSubmitLabel(true);
  clearSelectedEditorImage();
  closeEditorPopovers();
  openModal(els.editorModal);
  updateEditorContextBar();
  updateEditorWordStats();
  setTimeout(() => els.questionEditor.focus(), 50);
}

function clearSelectedEditorImage() {
  els.questionEditor.querySelectorAll("img.is-selected-media").forEach((img) => img.classList.remove("is-selected-media"));
  state.activeEditorImage = null;
}

function updateEditorContextBar(event = null) {
  const clickedImg = event?.target?.closest?.("#questionEditor img") || null;
  if (clickedImg) {
    clearSelectedEditorImage();
    clickedImg.classList.add("is-selected-media");
    state.activeEditorImage = clickedImg;
  } else if (event && event.type === "click" && !event.target.closest("#editorContextBar")) {
    clearSelectedEditorImage();
  }

  let cell = event?.target?.closest?.("#questionEditor td, #questionEditor th") || null;
  if (!cell) {
    const sel = window.getSelection();
    if (sel && sel.rangeCount) {
      const node = sel.anchorNode?.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      cell = node?.closest?.("#questionEditor td, #questionEditor th") || null;
    }
  }
  if (!cell && !event && state.activeEditorTableCell && els.questionEditor.contains(state.activeEditorTableCell)) {
    cell = state.activeEditorTableCell;
  }
  state.activeEditorTableCell = cell;

  const hasImg = !!(state.activeEditorImage && els.questionEditor.contains(state.activeEditorImage));
  const hasTable = !!(cell && els.questionEditor.contains(cell));
  els.editorTableActions.classList.toggle("hidden", !hasTable);
  els.editorImageActions.classList.toggle("hidden", !hasImg);
  els.reeditDrawingBtn.classList.toggle("hidden", !(hasImg && state.activeEditorImage.dataset.drawingItems));
  els.editorContextBar.classList.toggle("hidden", !hasTable && !hasImg);
}

function runEditorTableAction(action) {
  const cell = state.activeEditorTableCell;
  const table = cell?.closest?.("table.editor-insert-table");
  if (!table) return;
  const row = cell.closest("tr");
  const colIndex = Array.from(row.children).indexOf(cell);
  const colCount = row.children.length || 1;

  let nextCell = cell;
  if (action === "add-row") {
    const tbody = table.querySelector("tbody") || table;
    const newRow = document.createElement("tr");
    newRow.innerHTML = Array.from({ length: colCount }, () => "<td><br></td>").join("");
    if (row.parentElement?.tagName === "THEAD") tbody.prepend(newRow);
    else row.after(newRow);
    nextCell = newRow.children[Math.max(0, colIndex)] || cell;
  } else if (action === "add-col") {
    table.querySelectorAll("tr").forEach((tr) => {
      const isHead = tr.parentElement?.tagName === "THEAD";
      const el = document.createElement(isHead ? "th" : "td");
      el.innerHTML = isHead ? `Başlık ${tr.children.length + 1}` : "<br>";
      const ref = tr.children[colIndex];
      if (ref) ref.after(el);
      else tr.appendChild(el);
    });
  } else if (action === "del-row") {
    const allRows = table.querySelectorAll("tr");
    if (allRows.length <= 1) {
      table.remove();
      nextCell = null;
    } else {
      row.remove();
      nextCell = table.querySelector("td, th");
    }
  } else if (action === "del-col") {
    if (colCount <= 1) {
      table.remove();
      nextCell = null;
    } else {
      table.querySelectorAll("tr").forEach((tr) => tr.children[colIndex]?.remove());
      nextCell = table.querySelector("td, th");
    }
  } else if (action === "del-table") {
    table.remove();
    nextCell = null;
  }
  state.activeEditorTableCell = nextCell && els.questionEditor.contains(nextCell) ? nextCell : null;
  updateEditorContextBar();
  updateEditorWordStats();
}

function styleSelectedEditorImage({ width, align }) {
  const img = state.activeEditorImage;
  if (!img || !els.questionEditor.contains(img)) return;
  if (width) img.style.width = width;
  if (align === "center") {
    img.style.marginLeft = "auto";
    img.style.marginRight = "auto";
  } else if (align === "left") {
    img.style.marginLeft = "0";
    img.style.marginRight = "auto";
  }
}

function saveEditorSelection() {
  const selection = window.getSelection();
  if (!selection || !selection.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (els.questionEditor.contains(range.commonAncestorContainer)) {
    state.savedEditorRange = range.cloneRange();
  }
}

function restoreEditorSelection() {
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  if (state.savedEditorRange && els.questionEditor.contains(state.savedEditorRange.commonAncestorContainer)) {
    selection.addRange(state.savedEditorRange);
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(els.questionEditor);
  range.collapse(false);
  selection.addRange(range);
  state.savedEditorRange = range;
}

function closeEditorPopovers(except = null) {
  [els.tablePickerPopover, els.equationPickerPopover, els.symbolPickerPopover, els.toolsDropdown].forEach((panel) => {
    if (panel && panel !== except) panel.classList.add("hidden");
  });
  [
    [els.toolsMenuBtn, els.toolsDropdown],
    [els.insertTableBtn, els.tablePickerPopover],
    [els.insertSigmaBtn, els.equationPickerPopover],
    [els.insertEquationBtn, els.equationPickerPopover],
    [els.insertOmegaBtn, els.symbolPickerPopover],
  ].forEach(([btn, panel]) => {
    if (btn && panel) btn.setAttribute("aria-expanded", String(!panel.classList.contains("hidden")));
  });
}

function toggleEditorPopover(popover, trigger) {
  const opening = popover.classList.contains("hidden");
  closeEditorPopovers();
  if (!opening) return;
  popover.classList.remove("hidden");
  const modal = els.editorModal.querySelector(".editor-modal");
  const modalRect = modal.getBoundingClientRect();
  const trigRect = trigger.getBoundingClientRect();
  const popWidth = popover.offsetWidth || 280;
  const top = Math.max(54, trigRect.bottom - modalRect.top + 6);
  const left = clamp(trigRect.left - modalRect.left, 12, Math.max(12, modalRect.width - popWidth - 12));
  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;
  popover.style.maxHeight = `${Math.max(150, Math.floor(modalRect.height - top - 12))}px`;
  trigger.setAttribute("aria-expanded", "true");
  if (popover === els.equationPickerPopover) updateEquationPreview();
}

function highlightTableGrid(rows, cols) {
  els.tableGridLabel.textContent = `${rows} × ${cols} Tablo`;
  els.tableGridPicker.querySelectorAll(".table-grid-cell").forEach((cell) => {
    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    cell.classList.toggle("active", r <= rows && c <= cols);
  });
}

function buildTableGridPicker() {
  if (!els.tableGridPicker || els.tableGridPicker.childElementCount) return;
  const maxRows = 6;
  const maxCols = 8;
  for (let r = 1; r <= maxRows; r++) {
    for (let c = 1; c <= maxCols; c++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "table-grid-cell";
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);
      cell.setAttribute("aria-label", `${r} satır ${c} sütun`);
      cell.addEventListener("pointerenter", () => {
        els.tableRowsInput.value = String(r);
        els.tableColsInput.value = String(c);
        highlightTableGrid(r, c);
      });
      cell.addEventListener("click", () => {
        insertCustomTable(r, c, els.tableHeaderToggle.checked);
      });
      els.tableGridPicker.appendChild(cell);
    }
  }
  highlightTableGrid(3, 3);
}

function insertCustomTable(rowsInput, colsInput, withHeader) {
  const rows = clamp(Number.parseInt(rowsInput, 10) || 3, 1, 12);
  const cols = clamp(Number.parseInt(colsInput, 10) || 3, 1, 10);
  const headCells = Array.from({ length: cols }, (_, i) => `<th>Başlık ${i + 1}</th>`).join("");
  const bodyRow = `<tr>${Array.from({ length: cols }, () => "<td><br></td>").join("")}</tr>`;
  const thead = withHeader ? `<thead><tr>${headCells}</tr></thead>` : "";
  const tbody = `<tbody>${bodyRow.repeat(rows)}</tbody>`;
  insertEditorHtml(`<table class="editor-insert-table">${thead}${tbody}</table><p><br></p>`);
}

function setEquationTab(tab) {
  state.activeEqTab = tab;
  els.equationPickerPopover.querySelectorAll("[data-eq-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.eqTab === tab);
  });
  els.equationPickerPopover.querySelectorAll("[data-eq-panel]").forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.eqPanel !== tab);
  });
  els.confirmInsertEquationBtn.classList.toggle("hidden", tab === "presets");
  updateEquationPreview();
}

function buildEquationHtml() {
  if (state.activeEqTab === "frac") {
    const num = escapeHtml(els.eqNumInput.value.trim() || "a");
    const den = escapeHtml(els.eqDenInput.value.trim() || "b");
    return `<span class="math-frac"><span class="math-num">${num}</span><span class="math-den">${den}</span></span>`;
  }
  if (state.activeEqTab === "root") {
    const deg = els.eqRootDegInput.value.trim();
    const val = escapeHtml(els.eqRootValInput.value.trim() || "x");
    const sup = deg && deg !== "2" ? `<sup>${escapeHtml(deg)}</sup>` : "";
    return `<span class="math-root">${sup}√<span class="math-radicand">${val}</span></span>`;
  }
  if (state.activeEqTab === "power") {
    const base = escapeHtml(els.eqBaseInput.value.trim() || "x");
    const sup = els.eqSupInput.value.trim();
    const sub = els.eqSubInput.value.trim();
    return `<span class="math-expression">${base}${sup ? `<sup>${escapeHtml(sup)}</sup>` : ""}${sub ? `<sub>${escapeHtml(sub)}</sub>` : ""}</span>`;
  }
  return "";
}

function updateEquationPreview() {
  if (!els.eqLivePreview) return;
  els.eqLivePreview.innerHTML = buildEquationHtml() || '<span class="muted-eq">Hazır ifadeden birine tıklayın</span>';
}

function insertChoiceTemplate(count) {
  const letters = ["A", "B", "C", "D", "E"].slice(0, count);
  const items = letters.map((letter) => `<p><b>${letter})</b> &nbsp;</p>`).join("");
  insertEditorHtml(`<div class="editor-choice-list">${items}</div><p><br></p>`);
}

function updateEditorWordStats() {
  if (!els.editorWordStats) return;
  const text = stripHtml(els.questionEditor.innerHTML).replace(/\u00a0/g, " ").trim();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  els.editorWordStats.textContent = `${words} kelime · ${text.length} karakter`;
}

function insertEditorHtml(html) {
  openModal(els.editorModal);
  els.questionEditor.focus();
  restoreEditorSelection();
  let inserted = false;
  try {
    inserted = document.execCommand("insertHTML", false, html);
  } catch {}
  if (!inserted) {
    const selection = window.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0) : document.createRange();
    if (!els.questionEditor.contains(range.commonAncestorContainer)) {
      range.selectNodeContents(els.questionEditor);
      range.collapse(false);
    }
    range.deleteContents();
    const fragment = range.createContextualFragment(html);
    const lastNode = fragment.lastChild;
    range.insertNode(fragment);
    if (lastNode) {
      range.setStartAfter(lastNode);
      range.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  }
  saveEditorSelection();
  updateEditorWordStats();
  closeEditorPopovers();
}

function uploadEditorQuestion() {
  clearSelectedEditorImage();
  const html = els.questionEditor.innerHTML.trim();
  if (!html) {
    showToast("Önce soru metni yaz");
    return;
  }
  const existing = state.editingManualQuestionId ? findQuestion(state.editingManualQuestionId) : null;
  if (existing && existing.kind === "manual") {
    existing.html = html;
    existing.expanded = els.editorQuestionType.value === "Geniş";
    existing.asDescription = els.editorQuestionType.value === "Açıklama";
    showToast("Soru güncellendi");
  } else {
    state.questions.push({
      id: makeId(),
      kind: "manual",
      html,
      source: "Soru Editörü",
      answer: "",
      loaded: true,
      expanded: els.editorQuestionType.value === "Geniş",
      asDescription: els.editorQuestionType.value === "Açıklama",
      bottomGap: 0,
      customGap: false,
      createdAt: new Date().toISOString(),
    });
    showToast("Editörden soru yüklendi");
  }
  state.editingManualQuestionId = null;
  setEditorSubmitLabel(false);
  els.questionEditor.innerHTML = "";
  state.savedEditorRange = null;
  updateEditorContextBar();
  updateEditorWordStats();
  closeEditorPopovers();
  closeModal(els.editorModal);
  renderQuestionGrid();
  updateBadges();
}

function cloneDrawingItems(items) {
  return JSON.parse(JSON.stringify(items));
}

function pushDrawingHistory() {
  state.drawingUndoStack.push({
    items: cloneDrawingItems(state.drawingItems),
    pointIndex: state.drawingPointIndex,
  });
  if (state.drawingUndoStack.length > 50) state.drawingUndoStack.shift();
  state.drawingRedoStack = [];
}

function openDrawingStudio({ editImg = null } = {}) {
  state.drawingPreview = null;
  state.drawingDown = false;
  state.drawingStart = null;
  state.drawingTransform = null;
  state.selectedDrawingIndex = null;
  state.editingDrawingItemIndex = null;
  state.editingEditorDrawingImg = null;
  if (editImg && editImg.dataset.drawingItems) {
    try {
      const parsed = JSON.parse(editImg.dataset.drawingItems);
      if (Array.isArray(parsed)) {
        state.drawingItems = parsed;
        state.drawingUndoStack = [];
        state.drawingRedoStack = [];
        state.drawingPointIndex = parsed.filter((item) => item.type === "point").length;
        state.editingEditorDrawingImg = editImg;
        setDrawingTool("select");
      }
    } catch {}
  } else {
    setDrawingTool(state.drawingTool === "select" && !state.drawingItems.length ? "segment" : state.drawingTool);
  }
  closeDrawingTextPopover();
  els.moreDrawingModal.classList.add("hidden");
  updateDrawingControlsUi();
  redrawDrawingCanvas();
  openModal(els.drawingModal);
}

function setDrawingTool(tool) {
  state.drawingTool = tool;
  els.drawingModal.querySelectorAll("[data-tool]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tool === tool);
  });
  els.moreDrawingModal.classList.add("hidden");
  closeDrawingTextPopover();
  state.drawingTextArmed = tool === "text" || tool === "math";
  if (tool === "select") els.drawingHint.textContent = "Taşımak veya köşe tutamacından boyutlandırmak için bir şekle tıklayın · Delete: sil";
  else if (state.drawingTextArmed) els.drawingHint.textContent = "Metin yerleştirmek için tuvalde istediğiniz noktaya tıklayın";
  else if (tool === "point") els.drawingHint.textContent = "Harfli nokta (A, B, C...) koymak için tuvale tıklayın";
  else if (tool === "free") els.drawingHint.textContent = "Serbest çizim yapmak için basılı tutup sürükleyin";
  else els.drawingHint.textContent = "Canlı önizleme için basılı tutup sürükleyin · Shift: kare / 15° açı";
  if (tool !== "select" && state.selectedDrawingIndex !== null) {
    state.selectedDrawingIndex = null;
    updateDrawingControlsUi();
    redrawDrawingCanvas();
  }
}

function updateDrawingControlsUi() {
  const hasSelected = state.selectedDrawingIndex !== null && !!state.drawingItems[state.selectedDrawingIndex];
  if (els.drawingUndoBtn) els.drawingUndoBtn.disabled = state.drawingUndoStack.length === 0;
  if (els.drawingRedoBtn) els.drawingRedoBtn.disabled = state.drawingRedoStack.length === 0;
  if (els.drawingDuplicateBtn) els.drawingDuplicateBtn.disabled = !hasSelected;
  if (els.drawingDeleteSelectedBtn) els.drawingDeleteSelectedBtn.disabled = !hasSelected;
  if (els.drawingClearBtn) els.drawingClearBtn.disabled = state.drawingItems.length === 0;
  if (els.drawingItemCount) els.drawingItemCount.textContent = `${state.drawingItems.length} nesne`;
}

function syncDrawingPropbarToItem(item) {
  if (!item) return;
  if (item.color) {
    state.drawingColor = item.color;
    els.drawingModal.querySelectorAll("[data-draw-color]").forEach((btn) => btn.classList.toggle("active", btn.dataset.drawColor === item.color));
  }
  if (item.width) {
    state.drawingWidth = item.width;
    els.drawingModal.querySelectorAll("[data-draw-width]").forEach((btn) => btn.classList.toggle("active", Number(btn.dataset.drawWidth) === item.width));
  }
  state.drawingDashed = !!item.dashed;
  els.drawingDashedToggle.classList.toggle("active", state.drawingDashed);
  els.drawingDashedToggle.setAttribute("aria-pressed", String(state.drawingDashed));
}

function undoDrawing() {
  if (!state.drawingUndoStack.length) return;
  state.drawingRedoStack.push({
    items: cloneDrawingItems(state.drawingItems),
    pointIndex: state.drawingPointIndex,
  });
  const snap = state.drawingUndoStack.pop();
  state.drawingItems = snap.items;
  state.drawingPointIndex = snap.pointIndex;
  if (state.selectedDrawingIndex !== null && !state.drawingItems[state.selectedDrawingIndex]) {
    state.selectedDrawingIndex = null;
  }
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function redoDrawing() {
  if (!state.drawingRedoStack.length) return;
  state.drawingUndoStack.push({
    items: cloneDrawingItems(state.drawingItems),
    pointIndex: state.drawingPointIndex,
  });
  const snap = state.drawingRedoStack.pop();
  state.drawingItems = snap.items;
  state.drawingPointIndex = snap.pointIndex;
  if (state.selectedDrawingIndex !== null && !state.drawingItems[state.selectedDrawingIndex]) {
    state.selectedDrawingIndex = null;
  }
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function duplicateSelectedDrawingItem() {
  if (state.selectedDrawingIndex === null) return;
  const item = state.drawingItems[state.selectedDrawingIndex];
  if (!item) return;
  pushDrawingHistory();
  const copy = cloneDrawingItems([item])[0];
  translateDrawingItem(copy, 20, 20);
  state.drawingItems.push(copy);
  state.selectedDrawingIndex = state.drawingItems.length - 1;
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function deleteSelectedDrawingItem() {
  if (state.selectedDrawingIndex === null || !state.drawingItems[state.selectedDrawingIndex]) return;
  pushDrawingHistory();
  state.drawingItems.splice(state.selectedDrawingIndex, 1);
  state.selectedDrawingIndex = null;
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function clearDrawing() {
  if (!state.drawingItems.length) return;
  pushDrawingHistory();
  state.drawingItems = [];
  state.drawingPreview = null;
  state.selectedDrawingIndex = null;
  state.drawingPointIndex = 0;
  closeDrawingTextPopover();
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function openDrawingTextPopover(point, initialText = "") {
  state.drawingPendingTextPoint = point;
  const stageRect = els.drawingCanvas.parentElement.getBoundingClientRect();
  const canvasRect = els.drawingCanvas.getBoundingClientRect();
  const screenX = canvasRect.left - stageRect.left + (point.x / els.drawingCanvas.width) * canvasRect.width;
  const screenY = canvasRect.top - stageRect.top + (point.y / els.drawingCanvas.height) * canvasRect.height;
  els.drawingTextPopover.classList.remove("hidden");
  const popW = els.drawingTextPopover.offsetWidth || 268;
  const popH = els.drawingTextPopover.offsetHeight || 120;
  els.drawingTextPopover.style.left = `${clamp(screenX, 12, Math.max(12, stageRect.width - popW - 12))}px`;
  els.drawingTextPopover.style.top = `${clamp(screenY, 12, Math.max(12, stageRect.height - popH - 12))}px`;
  els.drawingTextInput.value = initialText;
  els.drawingTextInput.placeholder = state.drawingTool === "math" ? "Örn: √x, x², α" : "Örn: A, 12 cm, 90°";
  setTimeout(() => {
    els.drawingTextInput.focus();
    els.drawingTextInput.select();
  }, 20);
}

function closeDrawingTextPopover() {
  state.drawingPendingTextPoint = null;
  state.editingDrawingItemIndex = null;
  if (els.drawingTextPopover) els.drawingTextPopover.classList.add("hidden");
}

function commitDrawingText() {
  const text = els.drawingTextInput.value.trim();
  const point = state.drawingPendingTextPoint;
  const editIndex = state.editingDrawingItemIndex;
  closeDrawingTextPopover();
  if (!text) return;
  if (editIndex !== null && state.drawingItems[editIndex]) {
    pushDrawingHistory();
    state.drawingItems[editIndex].text = text;
    updateDrawingControlsUi();
    redrawDrawingCanvas();
    return;
  }
  if (!point) return;
  pushDrawingHistory();
  state.drawingItems.push({
    type: state.drawingTool === "math" ? "math" : "text",
    x: point.x,
    y: point.y,
    text,
    color: state.drawingColor,
    size: 22,
  });
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function getDrawingItemBox(item) {
  if (item.type === "point") {
    return { x1: item.x - 10, y1: item.y - 24, x2: item.x + 26, y2: item.y + 10 };
  }
  if (item.type === "text" || item.type === "math") {
    const size = item.size || 22;
    drawCtx.save();
    drawCtx.font = item.type === "math" ? `italic ${size}px "Times New Roman", serif` : `600 ${size}px Arial, sans-serif`;
    const width = Math.max(20, drawCtx.measureText(item.text || "").width);
    drawCtx.restore();
    return { x1: item.x - 4, y1: item.y - size, x2: item.x + width + 4, y2: item.y + 8 };
  }
  if (item.type === "free") {
    const pts = item.points || [];
    if (!pts.length) return { x1: 0, y1: 0, x2: 0, y2: 0 };
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    pts.forEach((p) => {
      x1 = Math.min(x1, p.x);
      y1 = Math.min(y1, p.y);
      x2 = Math.max(x2, p.x);
      y2 = Math.max(y2, p.y);
    });
    return { x1, y1, x2, y2 };
  }
  if (["circle", "sector", "arc"].includes(item.type)) {
    const r = Math.hypot(item.end.x - item.start.x, item.end.y - item.start.y);
    return { x1: item.start.x - r, y1: item.start.y - r, x2: item.start.x + r, y2: item.start.y + r };
  }
  if (item.type === "angle") {
    const rayLen = Math.max(36, Math.hypot(item.end.x - item.start.x, item.end.y - item.start.y));
    return {
      x1: Math.min(item.start.x, item.end.x, item.start.x + rayLen),
      y1: Math.min(item.start.y, item.end.y),
      x2: Math.max(item.start.x, item.end.x, item.start.x + rayLen),
      y2: Math.max(item.start.y, item.end.y),
    };
  }
  return {
    x1: Math.min(item.start.x, item.end.x),
    y1: Math.min(item.start.y, item.end.y),
    x2: Math.max(item.start.x, item.end.x),
    y2: Math.max(item.start.y, item.end.y),
  };
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hitTestDrawingItem(item, pt) {
  const tol = Math.max(10, (item.width || 2.5) + 6);
  if (item.type === "point") return Math.hypot(pt.x - item.x, pt.y - item.y) <= 16;
  if (item.type === "segment" || item.type === "arrow") {
    return pointToSegmentDist(pt.x, pt.y, item.start.x, item.start.y, item.end.x, item.end.y) <= tol;
  }
  if (item.type === "circle") {
    const r = Math.hypot(item.end.x - item.start.x, item.end.y - item.start.y);
    const d = Math.hypot(pt.x - item.start.x, pt.y - item.start.y);
    return Math.abs(d - r) <= tol || d <= 14;
  }
  if (item.type === "free") {
    const pts = item.points || [];
    for (let i = 1; i < pts.length; i++) {
      if (pointToSegmentDist(pt.x, pt.y, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) <= tol) return true;
    }
    return false;
  }
  const box = getDrawingItemBox(item);
  return pt.x >= box.x1 - 8 && pt.x <= box.x2 + 8 && pt.y >= box.y1 - 8 && pt.y <= box.y2 + 8;
}

function getSelectionHandles(item) {
  if (["segment", "arrow", "circle", "sector", "arc", "angle"].includes(item.type)) {
    return [
      { id: "start", x: item.start.x, y: item.start.y },
      { id: "end", x: item.end.x, y: item.end.y },
    ];
  }
  if (["rect", "triangle", "rightTriangle", "ellipse", "polygon", "pentagon", "parallelogram", "trapezoid", "axes"].includes(item.type)) {
    const x1 = Math.min(item.start.x, item.end.x);
    const y1 = Math.min(item.start.y, item.end.y);
    const x2 = Math.max(item.start.x, item.end.x);
    const y2 = Math.max(item.start.y, item.end.y);
    return [
      { id: "nw", x: x1, y: y1 },
      { id: "ne", x: x2, y: y1 },
      { id: "se", x: x2, y: y2 },
      { id: "sw", x: x1, y: y2 },
    ];
  }
  return [];
}

function translateDrawingItem(item, dx, dy) {
  if (item.type === "point" || item.type === "text" || item.type === "math") {
    item.x += dx;
    item.y += dy;
  } else if (item.type === "free") {
    (item.points || []).forEach((pt) => {
      pt.x += dx;
      pt.y += dy;
    });
  } else if (item.start && item.end) {
    item.start.x += dx;
    item.start.y += dy;
    item.end.x += dx;
    item.end.y += dy;
  }
}

function resizeDrawingItemHandle(item, origItem, handleId, pt) {
  if (handleId === "start") {
    item.start = { x: pt.x, y: pt.y };
    return;
  }
  if (handleId === "end") {
    item.end = { x: pt.x, y: pt.y };
    return;
  }
  const ox1 = Math.min(origItem.start.x, origItem.end.x);
  const oy1 = Math.min(origItem.start.y, origItem.end.y);
  const ox2 = Math.max(origItem.start.x, origItem.end.x);
  const oy2 = Math.max(origItem.start.y, origItem.end.y);
  let x1 = ox1, y1 = oy1, x2 = ox2, y2 = oy2;
  if (handleId === "nw") { x1 = pt.x; y1 = pt.y; }
  if (handleId === "ne") { x2 = pt.x; y1 = pt.y; }
  if (handleId === "se") { x2 = pt.x; y2 = pt.y; }
  if (handleId === "sw") { x1 = pt.x; y2 = pt.y; }
  item.start = { x: Math.min(x1, x2), y: Math.min(y1, y2) };
  item.end = { x: Math.max(x1, x2), y: Math.max(y1, y2) };
}

function renderSelectionOverlay(ctx, item) {
  ctx.save();
  const box = getDrawingItemBox(item);
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  if (item.type === "segment" || item.type === "arrow") {
    ctx.beginPath();
    ctx.moveTo(item.start.x, item.start.y);
    ctx.lineTo(item.end.x, item.end.y);
    ctx.stroke();
  } else {
    ctx.strokeRect(box.x1 - 5, box.y1 - 5, box.x2 - box.x1 + 10, box.y2 - box.y1 + 10);
  }
  ctx.setLineDash([]);
  getSelectionHandles(item).forEach((handle) => {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(handle.x - 5, handle.y - 5, 10, 10);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

function constrainDrawingEnd(start, end, tool, shiftKey) {
  if (!shiftKey) return end;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (tool === "segment" || tool === "arrow" || tool === "angle") {
    const len = Math.hypot(dx, dy);
    const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
    return { x: start.x + Math.cos(angle) * len, y: start.y + Math.sin(angle) * len };
  }
  if (tool === "rect" || tool === "ellipse" || tool === "rightTriangle") {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    return { x: start.x + (dx < 0 ? -side : side), y: start.y + (dy < 0 ? -side : side) };
  }
  return end;
}

function handleDrawingDoubleClick(event) {
  const pt = drawingPoint(event, { applySnap: false });
  for (let i = state.drawingItems.length - 1; i >= 0; i--) {
    const item = state.drawingItems[i];
    if ((item.type === "text" || item.type === "math") && hitTestDrawingItem(item, pt)) {
      state.selectedDrawingIndex = i;
      state.editingDrawingItemIndex = i;
      updateDrawingControlsUi();
      redrawDrawingCanvas();
      openDrawingTextPopover({ x: item.x, y: item.y }, item.text);
      return;
    }
  }
}

function startDrawing(event) {
  if (event.button !== 0 || !event.isPrimary) return;
  els.moreDrawingModal.classList.add("hidden");
  if (!els.drawingTextPopover.classList.contains("hidden")) closeDrawingTextPopover();

  if (state.drawingTool === "select") {
    const rawPt = drawingPoint(event, { applySnap: false });
    if (state.selectedDrawingIndex !== null && state.drawingItems[state.selectedDrawingIndex]) {
      const selItem = state.drawingItems[state.selectedDrawingIndex];
      const hitHandle = getSelectionHandles(selItem).find((h) => Math.hypot(rawPt.x - h.x, rawPt.y - h.y) <= 11);
      if (hitHandle) {
        state.drawingActivePointerId = event.pointerId;
        state.drawingTransform = {
          mode: "handle",
          handle: hitHandle.id,
          startPt: rawPt,
          origItem: cloneDrawingItems([selItem])[0],
          historyPushed: false,
        };
        try { els.drawingCanvas.setPointerCapture?.(event.pointerId); } catch {}
        return;
      }
    }
    let found = null;
    for (let i = state.drawingItems.length - 1; i >= 0; i--) {
      if (hitTestDrawingItem(state.drawingItems[i], rawPt)) {
        found = i;
        break;
      }
    }
    state.selectedDrawingIndex = found;
    if (found !== null) {
      const item = state.drawingItems[found];
      syncDrawingPropbarToItem(item);
      state.drawingActivePointerId = event.pointerId;
      state.drawingTransform = {
        mode: "move",
        startPt: rawPt,
        origItem: cloneDrawingItems([item])[0],
        historyPushed: false,
      };
      try { els.drawingCanvas.setPointerCapture?.(event.pointerId); } catch {}
    } else {
      state.drawingTransform = null;
    }
    updateDrawingControlsUi();
    redrawDrawingCanvas();
    return;
  }

  const point = drawingPoint(event, { applySnap: state.drawingTool !== "free" });
  if (state.drawingTool === "point") {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const idx = state.drawingPointIndex;
    const label = alphabet[idx % alphabet.length] + (idx >= alphabet.length ? String(Math.floor(idx / alphabet.length)) : "");
    pushDrawingHistory();
    state.drawingPointIndex += 1;
    state.drawingItems.push({ type: "point", x: point.x, y: point.y, label, color: state.drawingColor });
    updateDrawingControlsUi();
    redrawDrawingCanvas();
    return;
  }
  if (state.drawingTool === "text" || state.drawingTool === "math") {
    openDrawingTextPopover(point);
    return;
  }
  state.drawingDown = true;
  state.drawingStart = point;
  state.drawingActivePointerId = event.pointerId;
  state.drawingPreview = {
    type: state.drawingTool,
    start: point,
    end: point,
    points: state.drawingTool === "free" ? [point] : undefined,
    color: state.drawingColor,
    width: state.drawingWidth,
    dashed: state.drawingDashed,
  };
  try { els.drawingCanvas.setPointerCapture?.(event.pointerId); } catch {}
  redrawDrawingCanvas();
}

function moveDrawing(event) {
  if (state.drawingTool === "select") {
    const rawPt = drawingPoint(event, { applySnap: false });
    if (!state.drawingTransform) {
      let cursor = "default";
      if (state.selectedDrawingIndex !== null && state.drawingItems[state.selectedDrawingIndex]) {
        const hitHandle = getSelectionHandles(state.drawingItems[state.selectedDrawingIndex]).find((h) => Math.hypot(rawPt.x - h.x, rawPt.y - h.y) <= 11);
        if (hitHandle) cursor = "pointer";
      }
      if (cursor === "default") {
        for (let i = state.drawingItems.length - 1; i >= 0; i--) {
          if (hitTestDrawingItem(state.drawingItems[i], rawPt)) {
            cursor = "move";
            break;
          }
        }
      }
      els.drawingCanvas.style.cursor = cursor;
      return;
    }
    const tr = state.drawingTransform;
    const item = state.drawingItems[state.selectedDrawingIndex];
    if (!item) return;
    if (tr.mode === "move") {
      let dx = rawPt.x - tr.startPt.x;
      let dy = rawPt.y - tr.startPt.y;
      if (state.drawingSnap) {
        dx = Math.round(dx / 20) * 20;
        dy = Math.round(dy / 20) * 20;
      }
      if (!tr.historyPushed && (Math.abs(dx) >= 1 || Math.abs(dy) >= 1)) {
        pushDrawingHistory();
        tr.historyPushed = true;
      }
      const fresh = cloneDrawingItems([tr.origItem])[0];
      translateDrawingItem(fresh, dx, dy);
      state.drawingItems[state.selectedDrawingIndex] = fresh;
      els.drawingHint.textContent = `Taşınıyor: ${Math.round(dx)}, ${Math.round(dy)} px`;
    } else if (tr.mode === "handle") {
      const snappedPt = drawingPoint(event, { applySnap: true });
      if (!tr.historyPushed && Math.hypot(snappedPt.x - tr.startPt.x, snappedPt.y - tr.startPt.y) >= 1) {
        pushDrawingHistory();
        tr.historyPushed = true;
      }
      const fresh = cloneDrawingItems([tr.origItem])[0];
      resizeDrawingItemHandle(fresh, tr.origItem, tr.handle, snappedPt);
      state.drawingItems[state.selectedDrawingIndex] = fresh;
      els.drawingHint.textContent = "Köşe tutamacı ile boyutlandırılıyor";
    }
    redrawDrawingCanvas();
    return;
  }

  els.drawingCanvas.style.cursor = "crosshair";
  if (!state.drawingDown || !state.drawingStart || !state.drawingPreview) return;
  const rawPoint = drawingPoint(event, { applySnap: state.drawingTool !== "free" });
  if (state.drawingTool === "free") {
    const pts = state.drawingPreview.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(rawPoint.x - last.x, rawPoint.y - last.y) >= 2) {
      pts.push(rawPoint);
    }
  } else {
    const end = constrainDrawingEnd(state.drawingStart, rawPoint, state.drawingTool, event.shiftKey);
    state.drawingPreview.end = end;
    const dx = Math.round(Math.abs(end.x - state.drawingStart.x));
    const dy = Math.round(Math.abs(end.y - state.drawingStart.y));
    const len = Math.round(Math.hypot(dx, dy));
    if (state.drawingTool === "angle") {
      let deg = Math.round((-Math.atan2(end.y - state.drawingStart.y, end.x - state.drawingStart.x) * 180) / Math.PI);
      if (deg < 0) deg += 360;
      els.drawingHint.textContent = `Açı: ${deg}°`;
    } else if (["segment", "arrow", "circle"].includes(state.drawingTool)) {
      els.drawingHint.textContent = `${state.drawingTool === "circle" ? "Yarıçap" : "Uzunluk"}: ${len} px`;
    } else {
      els.drawingHint.textContent = `Boyut: ${dx} × ${dy} px`;
    }
  }
  redrawDrawingCanvas();
}

function finishDrawing(event) {
  if (state.drawingActivePointerId !== null) {
    try {
      if (els.drawingCanvas.hasPointerCapture?.(state.drawingActivePointerId)) {
        els.drawingCanvas.releasePointerCapture(state.drawingActivePointerId);
      }
    } catch {}
  }
  state.drawingActivePointerId = null;
  if (state.drawingTool === "select") {
    state.drawingTransform = null;
    updateDrawingControlsUi();
    redrawDrawingCanvas();
    return;
  }
  if (!state.drawingDown || !state.drawingStart || !state.drawingPreview) return;
  if (event.type !== "pointercancel") {
    const rawEnd = drawingPoint(event, { applySnap: state.drawingTool !== "free" });
    const preview = state.drawingPreview;
    if (preview.type === "free") {
      if (preview.points.length >= 2) {
        pushDrawingHistory();
        state.drawingItems.push(preview);
      }
    } else {
      preview.end = constrainDrawingEnd(state.drawingStart, rawEnd, preview.type, event.shiftKey);
      if (Math.hypot(preview.end.x - preview.start.x, preview.end.y - preview.start.y) >= 4) {
        pushDrawingHistory();
        state.drawingItems.push(preview);
      }
    }
  }
  state.drawingDown = false;
  state.drawingStart = null;
  state.drawingPreview = null;
  updateDrawingControlsUi();
  redrawDrawingCanvas();
}

function drawArrowHead(ctx, fromX, fromY, toX, toY, size = 11) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - size * Math.cos(angle - Math.PI / 6.5), toY - size * Math.sin(angle - Math.PI / 6.5));
  ctx.lineTo(toX - size * 0.78 * Math.cos(angle), toY - size * 0.78 * Math.sin(angle));
  ctx.lineTo(toX - size * Math.cos(angle + Math.PI / 6.5), toY - size * Math.sin(angle + Math.PI / 6.5));
  ctx.closePath();
  ctx.fill();
}

function drawSharpArrowLine(ctx, x1, y1, x2, y2, headSize = 10, { bothEnds = false } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  const trimEnd = Math.min(headSize * 0.72, len * 0.35);
  const trimStart = bothEnds ? trimEnd : 0;
  ctx.save();
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(x1 + ux * trimStart, y1 + uy * trimStart);
  ctx.lineTo(x2 - ux * trimEnd, y2 - uy * trimEnd);
  ctx.stroke();
  ctx.setLineDash([]);
  drawArrowHead(ctx, x1, y1, x2, y2, headSize);
  if (bothEnds) drawArrowHead(ctx, x2, y2, x1, y1, headSize);
  ctx.restore();
}

function renderDrawingItem(ctx, item, { isPreview = false } = {}) {
  ctx.save();
  ctx.strokeStyle = item.color || "#111827";
  ctx.fillStyle = item.color || "#111827";
  ctx.lineWidth = item.width || 2.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (item.dashed) ctx.setLineDash([8, 6]);
  if (isPreview) ctx.globalAlpha = 0.78;

  if (item.type === "point") {
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(item.x, item.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (item.label) {
      ctx.font = "bold 18px Arial, sans-serif";
      ctx.fillText(item.label, item.x + 8, item.y - 8);
    }
    ctx.restore();
    return;
  }

  if (item.type === "text" || item.type === "math") {
    ctx.setLineDash([]);
    ctx.font = item.type === "math"
      ? `italic ${item.size || 22}px "Times New Roman", serif`
      : `600 ${item.size || 20}px Arial, sans-serif`;
    ctx.fillText(item.text, item.x, item.y);
    ctx.restore();
    return;
  }

  if (item.type === "free") {
    const pts = item.points || [];
    if (pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const { start, end } = item;
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const w = Math.abs(start.x - end.x);
  const h = Math.abs(start.y - end.y);

  if (item.type === "segment") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else if (item.type === "arrow") {
    drawSharpArrowLine(ctx, start.x, start.y, end.x, end.y, 10 + (item.width || 2));
  } else if (item.type === "rect") {
    ctx.strokeRect(x, y, w, h);
  } else if (item.type === "parallelogram") {
    const skew = Math.min(w * 0.25, 42);
    ctx.beginPath();
    ctx.moveTo(x + skew, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - skew, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.stroke();
  } else if (item.type === "trapezoid") {
    const inset = w * 0.2;
    ctx.beginPath();
    ctx.moveTo(x + inset, y);
    ctx.lineTo(x + w - inset, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.stroke();
  } else if (item.type === "triangle") {
    ctx.beginPath();
    ctx.moveTo(x + w / 2, start.y <= end.y ? y : y + h);
    ctx.lineTo(x + w, start.y <= end.y ? y + h : y);
    ctx.lineTo(x, start.y <= end.y ? y + h : y);
    ctx.closePath();
    ctx.stroke();
  } else if (item.type === "rightTriangle") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(start.x, end.y);
    ctx.lineTo(end.x, end.y);
    ctx.closePath();
    ctx.stroke();
    const mark = Math.min(18, Math.max(8, Math.min(w, h) * 0.25));
    if (w > 18 && h > 18) {
      const sx = end.x >= start.x ? 1 : -1;
      const sy = start.y <= end.y ? -1 : 1;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(start.x, end.y + sy * mark);
      ctx.lineTo(start.x + sx * mark, end.y + sy * mark);
      ctx.lineTo(start.x + sx * mark, end.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(start.x + sx * (mark * 0.45), end.y + sy * (mark * 0.45), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.type === "circle") {
    const r = Math.hypot(end.x - start.x, end.y - start.y);
    ctx.beginPath();
    ctx.arc(start.x, start.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(start.x, start.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === "ellipse") {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.type === "pentagon") {
    drawPolygonTo(ctx, x + w / 2, y + h / 2, Math.min(w, h) / 2, 5);
  } else if (item.type === "polygon") {
    drawPolygonTo(ctx, x + w / 2, y + h / 2, Math.min(w, h) / 2, 6);
  } else if (item.type === "sector") {
    const r = Math.hypot(end.x - start.x, end.y - start.y);
    const a = Math.atan2(end.y - start.y, end.x - start.x);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.arc(start.x, start.y, r, a - Math.PI / 4, a + Math.PI / 4);
    ctx.closePath();
    ctx.stroke();
  } else if (item.type === "arc") {
    const r = Math.hypot(end.x - start.x, end.y - start.y);
    const a = Math.atan2(end.y - start.y, end.x - start.x);
    ctx.beginPath();
    ctx.arc(start.x, start.y, r, a - Math.PI / 3, a + Math.PI / 3);
    ctx.stroke();
  } else if (item.type === "angle") {
    const rayLen = Math.max(36, Math.hypot(end.x - start.x, end.y - start.y));
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const rayEndX = start.x + Math.cos(angle) * rayLen;
    const rayEndY = start.y + Math.sin(angle) * rayLen;
    ctx.beginPath();
    ctx.moveTo(start.x + rayLen, start.y);
    ctx.lineTo(start.x, start.y);
    ctx.lineTo(rayEndX, rayEndY);
    ctx.stroke();
    ctx.setLineDash([]);
    const absDeg = Math.abs((angle * 180) / Math.PI);
    if (Math.abs(absDeg - 90) <= 2) {
      const sy = angle < 0 ? -1 : 1;
      const mark = Math.min(18, rayLen * 0.3);
      ctx.beginPath();
      ctx.moveTo(start.x + mark, start.y);
      ctx.lineTo(start.x + mark, start.y + sy * mark);
      ctx.lineTo(start.x, start.y + sy * mark);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(start.x + mark * 0.45, start.y + sy * mark * 0.45, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(start.x, start.y, Math.min(28, rayLen * 0.38), angle < 0 ? angle : 0, angle < 0 ? 0 : angle);
      ctx.stroke();
    }
  } else if (item.type === "axes") {
    const cx = Math.round(x + w / 2);
    const cy = Math.round(y + h / 2);
    drawSharpArrowLine(ctx, x, cy, x + w, cy, 9, { bothEnds: true });
    drawSharpArrowLine(ctx, cx, y + h, cx, y, 9, { bothEnds: true });
    ctx.setLineDash([]);
    if (w > 40 && h > 40) {
      ctx.lineWidth = Math.max(1, (item.width || 2) * 0.65);
      for (let t = 20; t <= w / 2 - 18; t += 20) {
        ctx.beginPath();
        ctx.moveTo(cx + t, cy - 3.5);
        ctx.lineTo(cx + t, cy + 3.5);
        ctx.moveTo(cx - t, cy - 3.5);
        ctx.lineTo(cx - t, cy + 3.5);
        ctx.stroke();
      }
      for (let t = 20; t <= h / 2 - 18; t += 20) {
        ctx.beginPath();
        ctx.moveTo(cx - 3.5, cy + t);
        ctx.lineTo(cx + 3.5, cy + t);
        ctx.moveTo(cx - 3.5, cy - t);
        ctx.lineTo(cx + 3.5, cy - t);
        ctx.stroke();
      }
      ctx.font = 'italic 15px "Times New Roman", serif';
      ctx.fillText("x", x + w - 11, cy + 16);
      ctx.fillText("y", cx + 9, y + 12);
      ctx.fillText("O", cx - 14, cy + 15);
    }
  }
  ctx.restore();
}

function drawPolygonTo(ctx, cx, cy, radius, sides) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / sides;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
}

function renderDrawingGrid(ctx, width, height) {
  ctx.save();
  ctx.strokeStyle = "#eef3f9";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#dfe8f3";
  for (let x = 0; x <= width; x += 100) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 100) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function renderDrawingScene(ctx, width, height, { includeGrid = true, includePreview = true, includeSelection = true } = {}) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  if (includeGrid) renderDrawingGrid(ctx, width, height);
  state.drawingItems.forEach((item) => renderDrawingItem(ctx, item));
  if (includePreview && state.drawingPreview) renderDrawingItem(ctx, state.drawingPreview, { isPreview: true });
  if (includeSelection && state.selectedDrawingIndex !== null && state.drawingItems[state.selectedDrawingIndex]) {
    renderSelectionOverlay(ctx, state.drawingItems[state.selectedDrawingIndex]);
  }
}

function redrawDrawingCanvas() {
  renderDrawingScene(drawCtx, els.drawingCanvas.width, els.drawingCanvas.height, {
    includeGrid: state.drawingShowGrid,
    includePreview: true,
    includeSelection: true,
  });
}

function getDrawingBounds(items) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const expand = (x1, y1, x2, y2, pad = 12) => {
    minX = Math.min(minX, x1 - pad, x2 - pad);
    minY = Math.min(minY, y1 - pad, y2 - pad);
    maxX = Math.max(maxX, x1 + pad, x2 + pad);
    maxY = Math.max(maxY, y1 + pad, y2 + pad);
  };
  items.forEach((item) => {
    const pad = (item.width || 3) + 12;
    const box = getDrawingItemBox(item);
    expand(box.x1, box.y1, box.x2, box.y2, pad);
  });
  if (!Number.isFinite(minX)) return null;
  const margin = 20;
  const cx = Math.max(0, Math.floor(minX - margin));
  const cy = Math.max(0, Math.floor(minY - margin));
  const cw = Math.min(els.drawingCanvas.width - cx, Math.ceil(maxX + margin) - cx);
  const ch = Math.min(els.drawingCanvas.height - cy, Math.ceil(maxY + margin) - cy);
  return { x: cx, y: cy, width: Math.max(40, cw), height: Math.max(40, ch) };
}

function insertDrawingIntoEditor() {
  if (!state.drawingItems.length) {
    showToast("Önce bir şekil çizin");
    return;
  }
  const itemsSnapshot = cloneDrawingItems(state.drawingItems);
  const bounds = getDrawingBounds(itemsSnapshot) || { x: 0, y: 0, width: els.drawingCanvas.width, height: els.drawingCanvas.height };
  const scale = 2;
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = bounds.width * scale;
  exportCanvas.height = bounds.height * scale;
  const ectx = exportCanvas.getContext("2d");
  ectx.fillStyle = "#ffffff";
  ectx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  ectx.save();
  ectx.scale(scale, scale);
  ectx.translate(-bounds.x, -bounds.y);
  if (state.drawingExportGrid) renderDrawingGrid(ectx, els.drawingCanvas.width, els.drawingCanvas.height);
  itemsSnapshot.forEach((item) => renderDrawingItem(ectx, item));
  ectx.restore();
  const src = exportCanvas.toDataURL("image/png");
  const serialized = JSON.stringify(itemsSnapshot);
  const existingImg = state.editingEditorDrawingImg;
  state.editingEditorDrawingImg = null;
  state.drawingItems = [];
  state.drawingUndoStack = [];
  state.drawingRedoStack = [];
  state.selectedDrawingIndex = null;
  state.drawingPointIndex = 0;
  updateDrawingControlsUi();
  closeModal(els.drawingModal);
  if (existingImg && els.questionEditor.contains(existingImg)) {
    existingImg.src = src;
    existingImg.dataset.drawingItems = serialized;
    openModal(els.editorModal);
    updateEditorContextBar();
    updateEditorWordStats();
  } else {
    insertEditorHtml(`<img src="${src}" class="editor-drawing-img" data-drawing-items="${escapeHtml(serialized)}" alt="Geometrik çizim" />`);
  }
}

function drawingPoint(event, { applySnap = true } = {}) {
  const rect = els.drawingCanvas.getBoundingClientRect();
  const rawX = clamp(((event.clientX - rect.left) * els.drawingCanvas.width) / (rect.width || els.drawingCanvas.width), 0, els.drawingCanvas.width);
  const rawY = clamp(((event.clientY - rect.top) * els.drawingCanvas.height) / (rect.height || els.drawingCanvas.height), 0, els.drawingCanvas.height);
  if (!applySnap || !state.drawingSnap) return { x: rawX, y: rawY };
  return { x: Math.round(rawX / 20) * 20, y: Math.round(rawY / 20) * 20 };
}

async function openDocumentPreview() {
  if (!state.questions.some((q) => q.loaded !== false)) {
    showToast("Önce soruları ekleyin. Kırpma aracında Yükle düğmesini kullanın.");
    return;
  }
  const count = state.examKind === "sheet" ? 0 : Number(els.groupName.value);
  const groups = [2, 4].includes(count) ? ["A", "B", "C", "D"].slice(0, count) : [""];
  state.documentVariants = groups.map((group, index) => ({ group, questions: createBookletQuestions(index) }));
  state.documentGroup = groups[0];
  $("#docGroupWrap").classList.toggle("hidden", groups.length === 1);
  $("#docGroupSelect").innerHTML = groups.map((g) => `<option value="${g}">${g} Kitapçığı</option>`).join("");
  await refreshDocumentPreview();
}

function createBookletQuestions(variant) {
  if (!variant) return state.questions.slice();
  return getQuestionSections().flatMap(({ questions }) => {
    // A shared passage and its following questions travel together between booklets.
    const bundles = [];
    let passage = null;
    for (const question of questions) {
      if (question.asDescription) { passage = [question]; bundles.push(passage); }
      else if (passage) passage.push(question);
      else bundles.push([question]);
    }
    if (bundles.length < 2) return questions.slice();
    const shift = variant % bundles.length;
    return bundles.slice(shift).concat(bundles.slice(0, shift)).flat();
  });
}

function currentDocumentQuestions() {
  return state.documentVariants.find((v) => v.group === state.documentGroup)?.questions || state.questions;
}

function getDocumentTitle() {
  const title = els.testTitle.value.trim() || "MATEMATİK";
  return state.settings.printOptions.preserveTitleCase ? title : title.toLocaleUpperCase("tr-TR");
}

function setDocumentBusy(busy) {
  [els.downloadDocBtn, els.sideDownloadBtn, els.sideEmailBtn, els.sidePdfEmailBtn, $("#docGroupSelect"), els.docAutoFitSelect].forEach((button) => { if (button) button.disabled = busy; });
}

async function refreshDocumentPreview() {
  const version = (state.documentRenderVersion || 0) + 1;
  state.documentRenderVersion = version;
  state.pdfExportPromise = null;
  if (els.docAutoFitSelect && els.autoFitMode) els.docAutoFitSelect.value = els.autoFitMode.value || "standard";
  setDocumentBusy(true);
  openModal(els.documentModal);
  try {
    const layout = getPaperLayoutMetrics();
    els.docName.textContent = getDocumentTitle();
    els.finalPaper.className = `final-paper paper-${els.paperSize.value} orientation-${els.orientation.value} layout-${getPageLayout()}`;
    els.finalPaper.style.setProperty("--paper-width", `${layout.pageWidth}px`);
    els.finalPaper.style.setProperty("--paper-height", `${layout.pageHeight}px`);
    for (const side of ["top", "right", "bottom", "left"]) els.finalPaper.style.setProperty(`--paper-margin-${side}`, `${state.settings.margins[side]}cm`);
    els.finalPaper.innerHTML = '<div class="paper-loading">Sayfalar hazırlanıyor...</div>';
    const html = await buildFinalPaperHtml();
    if (version !== state.documentRenderVersion) return;
    els.finalPaper.innerHTML = html;
    positionPaperDividerLabels();
    $(".doc-preview").scrollTop = 0;
    fitDocumentZoom();
    updateDocumentPageSummary();
  } catch (error) {
    console.error(error);
    els.finalPaper.innerHTML = `<div class="paper-loading">${escapeHtml(error.message || "Sayfalar hazırlanamadı")}</div>`;
    els.docPageStatus.textContent = "Sayfa: 0 / 0";
    els.docInfoLine.textContent = "Önizleme hazırlanamadı";
    showToast("Sayfalar hazırlanamadı");
  } finally {
    if (version === state.documentRenderVersion) setDocumentBusy(!els.finalPaper.querySelector(".paper-page"));
  }
}

function getPaperLayoutMetrics() {
  const sizes = { a4: [210, 297], a5: [148, 210] };
  let [widthMm, heightMm] = sizes[els.paperSize.value] || sizes.a4;
  if (els.orientation.value === "landscape") [widthMm, heightMm] = [heightMm, widthMm];
  const pxPerMm = 96 / 25.4;
  const m = state.settings.margins;
  const contentWidth = (widthMm - 10 * (m.left + m.right)) * pxPerMm;
  const contentHeight = (heightMm - 10 * (m.top + m.bottom)) * pxPerMm;
  if (contentWidth < 100 || contentHeight < 160) throw new Error("Kenar boşluklarını küçültün; sorular için yeterli alan kalmadı.");
  const columns = Number(els.columnCount.value) || 2;
  return { widthMm, heightMm, pxPerMm, pageWidth: widthMm * pxPerMm, pageHeight: heightMm * pxPerMm, contentWidth, contentHeight, columns, columnGap: 18, columnWidth: (contentWidth - 18 * (columns - 1)) / columns };
}

function buildDocumentMeta() {
  const options = state.settings.printOptions;
  const exam = state.examKind === "written" ? (els.writtenType.value === "custom" ? els.customExamTitle.value.trim() : els.writtenType.value) : els.descriptionField.value.trim();
  const group = state.documentGroup ? `${state.documentGroup} Kitapçığı` : (state.examKind !== "sheet" && !["Grup Yok", "2", "4"].includes(els.groupName.value) ? els.groupName.value : "");
  const items = [
    exam,
    els.className.value.trim() ? `Sınıf/Şube: ${els.className.value.trim()}` : "",
    !options.hideBooklet ? group : "",
    state.examKind !== "sheet" && els.includeTeacher.checked ? `Öğretmen: ${els.teacherName.value.trim() || "__________________"}` : "",
  ].filter(Boolean);
  return items.length ? `<section class="final-meta ${options.compactMeta ? "compact" : ""} ${options.centerMeta ? "centered" : ""}">${items.map((text) => `<span>${escapeHtml(text)}</span>`).join("")}</section>` : "";
}

function getPageLayout() {
  const value = els.pageLayout.value;
  return ["classic", "academic", "ribbon", "form", "minimal"].includes(value) ? value : "classic";
}

let layoutPreviewHideTimer;

function updateLayoutPreviewSelection() {
  const selected = getPageLayout();
  els.layoutPreviewPopover.querySelectorAll("[data-preview-layout]").forEach((button) => {
    const active = button.dataset.previewLayout === selected;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function positionLayoutPreview() {
  if (els.layoutPreviewPopover.classList.contains("hidden")) return;
  const anchor = els.paperLayoutField.getBoundingClientRect();
  const popover = els.layoutPreviewPopover;
  const width = Math.min(500, window.innerWidth - 24);
  popover.style.width = `${width}px`;
  let left = window.innerWidth >= 850 ? (anchor.left > window.innerWidth / 2 ? anchor.left - width - 12 : anchor.right + 12) : anchor.left;
  left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
  const height = Math.min(popover.scrollHeight, window.innerHeight - 24);
  let top = window.innerWidth >= 850 ? anchor.top : anchor.bottom + 8;
  if (top + height > window.innerHeight - 12) top = anchor.top - height - 8;
  top = Math.max(12, Math.min(top, window.innerHeight - height - 12));
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
}

function showLayoutPreview() {
  clearTimeout(layoutPreviewHideTimer);
  updateLayoutPreviewSelection();
  els.layoutPreviewPopover.classList.remove("hidden");
  els.layoutPreviewToggle.setAttribute("aria-expanded", "true");
  positionLayoutPreview();
}

function hideLayoutPreview() {
  clearTimeout(layoutPreviewHideTimer);
  els.layoutPreviewPopover.classList.add("hidden");
  els.layoutPreviewToggle.setAttribute("aria-expanded", "false");
}

function scheduleHideLayoutPreview() {
  clearTimeout(layoutPreviewHideTimer);
  layoutPreviewHideTimer = setTimeout(() => {
    if (document.activeElement !== els.layoutPreviewToggle && !els.layoutPreviewPopover.contains(document.activeElement)) hideLayoutPreview();
  }, 180);
}

function bindLayoutPreview() {
  els.layoutPreviewToggle.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") showLayoutPreview();
  });
  els.layoutPreviewToggle.addEventListener("pointerleave", scheduleHideLayoutPreview);
  els.layoutPreviewToggle.addEventListener("focusout", scheduleHideLayoutPreview);
  els.layoutPreviewToggle.addEventListener("click", () => {
    showLayoutPreview();
    els.layoutPreviewPopover.querySelector(".layout-preview-choice.active")?.focus();
  });
  els.layoutPreviewPopover.addEventListener("pointerenter", () => clearTimeout(layoutPreviewHideTimer));
  els.layoutPreviewPopover.addEventListener("pointerleave", scheduleHideLayoutPreview);
  els.layoutPreviewPopover.addEventListener("focusout", scheduleHideLayoutPreview);
  els.layoutPreviewPopover.querySelectorAll("[data-preview-layout]").forEach((button) => {
    button.addEventListener("click", () => {
      els.pageLayout.value = button.dataset.previewLayout;
      els.pageLayout.dispatchEvent(new Event("change", { bubbles: true }));
      hideLayoutPreview();
    });
  });
  els.pageLayout.addEventListener("change", updateLayoutPreviewSelection);
  document.addEventListener("pointerdown", (event) => {
    if (!els.paperLayoutField.contains(event.target) && !els.layoutPreviewPopover.contains(event.target)) hideLayoutPreview();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideLayoutPreview();
  });
  document.addEventListener("scroll", positionLayoutPreview, true);
  window.addEventListener("resize", positionLayoutPreview);
  updateLayoutPreviewSelection();
}

let paperLogoSourcePromise;

function getPaperLogoSource() {
  if (!paperLogoSourcePromise) {
    paperLogoSourcePromise = (async () => {
      let image = document.querySelector(".layout-preview-sheet img");
      if (!image?.complete || !image.naturalWidth) {
        const source = window.location.pathname.startsWith("/app/") ? "/aren-logo-navy.png" : "./aren-logo-navy.png";
        image = await loadImageFromSrc(source);
      }
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/png");
    })().catch((error) => {
      paperLogoSourcePromise = null;
      throw new Error("Aren Academy logosu yüklenemedi. Sayfayı yeniden hazırlayın.", { cause: error });
    });
  }
  return paperLogoSourcePromise;
}

function buildPaperHeaderHtml(layout, firstPage, logoSource) {
  const title = escapeHtml(getDocumentTitle());
  const school = els.schoolName.value.trim();
  const schoolHtml = school ? `<span class="paper-school">${escapeHtml(school)}</span>` : "";
  const brand = !logoSource || layout === "classic" ? "" : `<div class="paper-brand-rule"><span aria-hidden="true"></span><img class="paper-logo" src="${logoSource}" alt="Aren Academy" /></div>`;
  const identity = layout === "form" && firstPage ? `<div class="paper-identity"><span>Adı Soyadı: __________________________</span><span>Sınıfı: ______</span><span>Numarası: ______</span></div>` : "";
  return `<header class="paper-header${school ? " has-school" : ""}">${brand}<h1 class="final-title"><span>${title}</span></h1>${schoolHtml}${identity}</header>`;
}

function buildCustomOpticHtml() {
  const co = state.settings.customOptic || defaultCustomOptic();
  const widthPercent = clamp(Number(co.widthPercent) || 100, 35, 100);
  return `<section class="final-optic final-optic-custom"><img src="${co.src}" alt="Özel optik form" style="width:${widthPercent}%;max-width:100%;height:auto;display:inline-block" /></section>`;
}

function buildPaperDividersHtml(layout, columns, bottomInsetPx = 0) {
  if (layout === "minimal" || columns < 2) return "";
  const bottomStyle = bottomInsetPx > 0 ? `;bottom:${Math.ceil(bottomInsetPx)}px` : "";
  return Array.from({ length: columns - 1 }, (_, index) => {
    const brand = isMemberEdition() && index === Math.floor((columns - 1) / 2) && ["academic", "ribbon"].includes(layout);
    const gutterCenter = (index + 1) * 100 / columns;
    const gutterOffset = ((index + 1) / columns - 0.5) * 18;
    return `<div class="paper-divider${brand ? " branded" : ""}" style="left:calc(${gutterCenter}% + ${gutterOffset}px)${bottomStyle}" aria-hidden="true">${brand ? '<span class="paper-divider-label">AREN ACADEMY</span>' : ""}</div>`;
  }).join("");
}

function positionPaperDividerLabels() {
  els.finalPaper.querySelectorAll(".paper-content").forEach((content) => {
    const label = content.querySelector(".paper-divider-label");
    if (!label) return;
    const height = content.clientHeight;
    // The rotated label's vertical footprint is its unrotated width.
    const halfLabel = label.offsetWidth / 2 + 8;
    const occupied = Array.from(content.children)
      .filter((child) => !child.classList.contains("final-questions") && !child.classList.contains("paper-divider"))
      .map((child) => [child.offsetTop, child.offsetTop + child.offsetHeight])
      .sort((a, b) => a[0] - b[0]);
    const free = [];
    let start = 0;
    for (const [top, bottom] of occupied) {
      if (top > start) free.push([start, top]);
      start = Math.max(start, bottom);
    }
    if (start < height) free.push([start, height]);
    const middle = height / 2;
    const positions = free.filter(([a, b]) => b - a >= halfLabel * 2)
      .map(([a, b]) => Math.max(a + halfLabel, Math.min(middle, b - halfLabel)));
    if (!positions.length) { label.hidden = true; return; }
    label.style.top = `${positions.reduce((best, pos) => Math.abs(pos - middle) < Math.abs(best - middle) ? pos : best)}px`;
  });
}

function buildWatermarkHtml(layout) {
  const wm = state.settings.watermark;
  if (!wm.enabled || (wm.type === "image" ? !wm.image : !wm.text)) return "";
  const angle = state.settings.printOptions.negativeWatermark ? -Math.abs(wm.angle) : wm.angle;
  const size = clamp(wm.size, 10, 100) / 100;
  const style = `opacity:${wm.opacity / 100};transform:translate(-50%,-50%) rotate(${angle}deg);width:${layout.contentWidth * size}px;color:${wm.color}`;
  if (wm.type === "image") return `<div class="paper-watermark" style="${style}"><img src="${wm.image}" alt="" /></div>`;
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = "700 100px Arial";
  const fontSize = Math.min(120, layout.contentWidth * size * 100 / Math.max(1, ctx.measureText(wm.text).width));
  return `<div class="paper-watermark" style="${style};font-size:${fontSize}px">${escapeHtml(wm.text)}</div>`;
}

async function buildFinalPaperHtml() {
  const layout = getPaperLayoutMetrics();
  const pageLayout = getPageLayout();
  const logoSource = !isMemberEdition() || pageLayout === "classic" ? "" : await getPaperLogoSource();
  const firstHeader = buildPaperHeaderHtml(pageLayout, true, logoSource);
  const nextHeader = buildPaperHeaderHtml(pageLayout, false, logoSource);
  const meta = buildDocumentMeta();
  const measure = document.createElement("div");
  measure.className = `print-measure final-paper layout-${pageLayout}`;
  document.body.appendChild(measure);
  try {
    await document.fonts.ready;
    const measureHtml = async (html, width) => {
      measure.style.width = `${width}px`;
      measure.innerHTML = html;
      await decodeDocumentImages(measure);
      const element = measure.firstElementChild;
      const css = getComputedStyle(element);
      return { height: element.getBoundingClientRect().height + parseFloat(css.marginTop || 0) + parseFloat(css.marginBottom || 0), element };
    };
    const firstHeaderHeight = (await measureHtml(firstHeader, layout.contentWidth)).height;
    const nextHeaderHeight = (await measureHtml(nextHeader, layout.contentWidth)).height;
    const metaHeight = meta ? (await measureHtml(meta, layout.contentWidth)).height : 0;
    const origFirstPageHeight = layout.contentHeight - firstHeaderHeight - metaHeight - 18;
    layout.firstPageHeight = origFirstPageHeight;
    layout.nextPageHeight = layout.contentHeight - nextHeaderHeight - 18;
    if (layout.firstPageHeight < 70) throw new Error("Başlık ve açıklama çok uzun. Açıklamayı veya kenar boşluklarını kısaltın.");
    const co = state.settings.customOptic || defaultCustomOptic();
    const useCustomOptic = els.includeOptic.checked && co.mode === "custom" && Boolean(co.src);
    let pinOpticOnFirstPage = false;
    let pinnedOpticHtml = "";
    let pinnedOpticHeight = 0;
    if (useCustomOptic && co.placement === "firstPageBottom") {
      pinnedOpticHtml = buildCustomOpticHtml();
      pinnedOpticHeight = (await measureHtml(pinnedOpticHtml, layout.contentWidth)).height;
      if (origFirstPageHeight - pinnedOpticHeight - 12 >= 90) {
        layout.firstPageHeight = origFirstPageHeight - pinnedOpticHeight - 12;
        pinOpticOnFirstPage = true;
      }
    }
    const autoFitMode = els.autoFitMode?.value || "standard";
    const itemOpts = { useCustomOptic, skipTrailingOptic: pinOpticOnFirstPage };
    let pages;
    if (autoFitMode === "standard") {
      const items = await buildPrintableQuestionItems(layout, measureHtml, itemOpts);
      pages = paginatePrintableItems(items, layout);
    } else {
      const items0 = await buildPrintableQuestionItems(layout, measureHtml, { ...itemOpts, autoScale: 1 });
      const pages0 = paginatePrintableItems(items0, layout, { forceSmartColumns: true });
      let targetPages = pages0.length;
      if (autoFitMode === "fit-1") targetPages = 1;
      else if (autoFitMode === "fit-2") targetPages = 2;
      else if (autoFitMode === "fit-auto" && pages0.length > 1) {
        const lastPage = pages0[pages0.length - 1];
        const fill = Math.max(...lastPage.columnHeights) / Math.max(1, lastPage.maxHeight);
        if (fill <= 0.58) targetPages = pages0.length - 1;
      }
      if (pages0.length > targetPages) {
        let low = 0.55;
        let high = 0.98;
        let bestPages = null;
        for (let iter = 0; iter < 5; iter += 1) {
          const mid = (low + high) / 2;
          const candItems = await buildPrintableQuestionItems(layout, measureHtml, { ...itemOpts, autoScale: mid });
          const candPages = paginatePrintableItems(candItems, layout, { forceSmartColumns: true });
          if (candPages.length <= targetPages) {
            bestPages = candPages;
            low = mid;
          } else {
            high = mid;
          }
        }
        if (bestPages) pages = bestPages;
        else {
          const minItems = await buildPrintableQuestionItems(layout, measureHtml, { ...itemOpts, autoScale: 0.55 });
          pages = paginatePrintableItems(minItems, layout, { forceSmartColumns: true });
        }
      } else {
        pages = pages0;
      }
    }
    const balancedSpread = autoFitMode === "balanced";
    const footerText = state.settings.printOptions.lineTextToggle ? state.settings.printOptions.lineTextValue : "";
    return pages.map((page, index) => {
      const isPinned = index === 0 && pinOpticOnFirstPage;
      const contentHeightStyle = isPinned ? origFirstPageHeight : (index === 0 ? layout.firstPageHeight : layout.nextPageHeight);
      const dividerInset = isPinned ? pinnedOpticHeight + 12 : 0;
      const pinnedHtml = isPinned ? `<div class="pinned-first-page-optic">${pinnedOpticHtml}</div>` : "";
      return `<section class="paper-page" data-page="${index + 1}">${index === 0 ? firstHeader : nextHeader}${index === 0 ? meta : ""}<div class="paper-content columns-${layout.columns}${isPinned ? " has-pinned-optic" : ""}" style="min-height:${contentHeightStyle}px">${buildPaperDividersHtml(pageLayout, layout.columns, dividerInset)}${renderPrintablePageSections(page.sections, layout.columns, { balancedSpread, maxHeight: page.maxHeight, columnHeights: page.columnHeights })}${pinnedHtml}</div>${buildWatermarkHtml(layout)}<footer>${footerText ? `<small>${escapeHtml(footerText)}</small>` : ""}<span>${index + 1}</span></footer></section>`;
    }).join("");
  } finally { measure.remove(); }
}

async function buildPrintableQuestionItems(layout, measureHtml, options = {}) {
  const autoScale = clamp(Number(options.autoScale || 1), 0.5, 1);
  const useCustomOptic = Boolean(options.useCustomOptic);
  const skipTrailingOptic = Boolean(options.skipTrailingOptic);
  const questions = currentDocumentQuestions();
  const numbers = getQuestionNumberMap(questions, false);
  const items = [];
  for (const info of getQuestionSections(questions)) {
    const { section, start } = info;
    const visible = info.questions.filter((q) => q.loaded !== false);
    if (!visible.length) continue;
    if (shouldShowSections()) {
      const html = section.title.trim() ? `<section class="final-section-title">${escapeHtml(section.title)}</section>` : "";
      items.push({ html, sectionStart: true, keepWithNext: true, fullWidth: section.newPage || layout.columns === 1, forceNewPage: start > 0 && section.newPage, estimatedHeight: html ? (await measureHtml(html, layout.columnWidth)).height : 0 });
    }
    for (const q of visible) {
      const number = numbers.get(q.id) || "";
      const width = q.expanded ? layout.contentWidth : layout.columnWidth;
      const gap = getQuestionGap(q);
      const gapCss = q.customGap || state.settings.globalGap > 0
        ? `${Math.round(gap * autoScale * 10) / 10}mm`
        : `${Math.max(5, Math.round(12 * autoScale))}px`;
      const basePrintWidth = q.expanded ? 100 : 82;
      const printWidth = `${Math.round(basePrintWidth * autoScale * 10) / 10}%`;
      const numberHtml = q.asDescription ? "" : `<b class="printed-question-number">${escapeHtml(number)}.</b>`;
      const content = q.kind === "manual" ? `<div class="printed-content">${q.html}</div>` : `<img src="${q.src}" alt="${escapeHtml(number)}. soru" />`;
      let html = `<article class="final-question ${q.expanded ? "expanded" : ""} ${q.asDescription ? "description" : ""}" data-question-id="${q.id}" style="--question-gap:${gapCss};--question-print-width:${printWidth}">${numberHtml}${content}</article>`;
      let result = await measureHtml(html, width);
      const heightScale = getQuestionHeightPercent(q) / 100;
      if (heightScale !== 1 || autoScale !== 1) {
        const image = result.element.querySelector(":scope > img");
        if (image) {
          if (heightScale !== 1) {
            image.style.height = `${image.offsetHeight * heightScale}px`;
            image.style.objectFit = "fill";
          }
        } else {
          const contentNode = result.element.querySelector(".printed-content");
          if (contentNode) {
            const box = document.createElement("div");
            box.className = "printed-height-box";
            box.style.height = `${contentNode.offsetHeight * autoScale * heightScale}px`;
            contentNode.before(box);
            box.appendChild(contentNode);
            if (autoScale !== 1) contentNode.style.width = `${(100 / autoScale).toFixed(2)}%`;
            contentNode.style.transform = `scale(${autoScale}, ${autoScale * heightScale})`;
            contentNode.style.transformOrigin = "top left";
          }
        }
        html = result.element.outerHTML;
        result = await measureHtml(html, width);
      }
      // Fit only a source that is taller than a complete page.
      if (result.height > layout.nextPageHeight) {
        const available = Math.max(40, layout.nextPageHeight - gap * autoScale * layout.pxPerMm - 40);
        const img = result.element.querySelector(":scope > img");
        if (img) img.style.cssText = `width:auto;max-width:var(--question-print-width,100%);height:auto;max-height:${available}px;margin-inline:auto;object-fit:contain`;
        else {
          const contentNode = result.element.querySelector(".printed-content");
          const canvas = await html2canvas(contentNode, { scale: 1.5, logging: false, backgroundColor: "#ffffff" });
          if (contentNode.parentElement.classList.contains("printed-height-box")) {
            contentNode.parentElement.style.height = "auto";
            contentNode.style.transform = "none";
            contentNode.style.width = "";
          }
          contentNode.innerHTML = `<img src="${canvas.toDataURL("image/png")}" style="width:auto;max-width:100%;max-height:${available}px;object-fit:contain" alt="" />`;
        }
        html = result.element.outerHTML;
        result = await measureHtml(html, width);
      }
      items.push({ html, fullWidth: Boolean(q.expanded), keepWithNext: Boolean(q.asDescription), estimatedHeight: result.height });
    }
  }
  for (const info of getQuestionSections(questions)) {
    const real = info.questions.filter((q) => q.loaded !== false && !q.asDescription);
    const sectionName = info.section.title ? ` · ${escapeHtml(info.section.title)}` : "";
    if (els.includeAnswerKey.checked) {
      const perPage = 4 * clamp(Math.floor((layout.nextPageHeight - 44) / 20), 1, 20);
      for (let i = 0; i < real.length; i += perPage) {
        const columns = buildAnswerColumns(real.slice(i, i + perPage), (q) => `<div class="answer-key-row"><span>${escapeHtml(numbers.get(q.id))}.</span><strong>${escapeHtml(q.answer || "-")}</strong></div>`);
        const html = `<section class="final-extra final-answer-key"><b>Cevap Anahtarı${sectionName}</b><div class="answer-columns">${columns}</div></section>`;
        items.push({ html, fullWidth: true, estimatedHeight: (await measureHtml(html, layout.contentWidth)).height });
      }
    }
    if (els.includeOptic.checked && !useCustomOptic) {
      const perPage = 4 * clamp(Math.floor((layout.nextPageHeight - 88) / 23), 1, 30);
      for (let i = 0; i < real.length; i += perPage) {
        const columns = buildAnswerColumns(real.slice(i, i + perPage), (q) => `<div class="optic-row"><span>${escapeHtml(numbers.get(q.id))}</span>${["A", "B", "C", "D", "E"].map((a) => `<em>${a}</em>`).join("")}</div>`);
        const html = `<section class="final-optic"><b>Optik Form${sectionName}</b><div class="optic-identity"><span>Adı Soyadı:</span><span class="optic-name-line"></span></div><div class="answer-columns">${columns}</div></section>`;
        items.push({ html, fullWidth: true, estimatedHeight: (await measureHtml(html, layout.contentWidth)).height });
      }
    }
  }
  if (useCustomOptic && !skipTrailingOptic) {
    const co = state.settings.customOptic || defaultCustomOptic();
    const customHtml = buildCustomOpticHtml();
    items.push({
      html: customHtml,
      fullWidth: true,
      forceNewPage: co.placement === "newPage",
      estimatedHeight: (await measureHtml(customHtml, layout.contentWidth)).height,
    });
  }
  return items;
}

function buildAnswerColumns(questions, renderRow) {
  const rows = Math.ceil(questions.length / 4);
  return Array.from({ length: 4 }, (_, index) => `<div class="answer-column">${questions.slice(index * rows, (index + 1) * rows).map(renderRow).join("")}</div>`).join("");
}

function createPrintPage(layout, index) {
  return { sections: [], columnHeights: Array(layout.columns).fill(0), maxHeight: index === 0 ? layout.firstPageHeight : layout.nextPageHeight };
}

function paginatePrintableItems(items, layout, options = {}) {
  const forceSmartColumns = Boolean(options.forceSmartColumns);
  const pages = [createPrintPage(layout, 0)];
  let flowColumn = 0;
  const addPage = () => { const page = createPrintPage(layout, pages.length); pages.push(page); flowColumn = 0; return page; };
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    let page = pages[pages.length - 1];
    if (item.forceNewPage && page.sections.length) page = addPage();
    let needed = item.estimatedHeight;
    let follower = i;
    while (items[follower]?.keepWithNext && items[follower + 1] && !items[follower + 1].forceNewPage) needed += items[++follower].estimatedHeight;
    if (needed > layout.nextPageHeight) needed = item.estimatedHeight;
    if (item.fullWidth) {
      let used = Math.max(...page.columnHeights);
      if (used + needed > page.maxHeight && (used > 0 || pages.length === 1)) { page = addPage(); used = 0; }
      if (item.html) page.sections.push({ type: "full", html: item.html });
      page.columnHeights.fill(used + item.estimatedHeight);
      flowColumn = 0;
      continue;
    }
    let col = (els.smartLayout.checked || forceSmartColumns) ? indexOfShortestColumn(page.columnHeights) : flowColumn;
    if (item.sectionStart && page.columnHeights[col] > 0) col++;
    if (col >= layout.columns) { page = addPage(); col = 0; }
    if (page.columnHeights[col] + needed > page.maxHeight) {
      let next = col + 1;
      while (next < layout.columns && page.columnHeights[next] + needed > page.maxHeight) next++;
      if (next < layout.columns) col = next;
      else { page = addPage(); col = 0; }
    }
    let band = page.sections[page.sections.length - 1];
    if (band?.type !== "columns") {
      band = { type: "columns", columns: Array.from({ length: layout.columns }, () => []) };
      page.sections.push(band);
    }
    band.columns[col].push(item.html);
    page.columnHeights[col] += item.estimatedHeight;
    flowColumn = col;
  }
  return pages.filter((p) => p.sections.length);
}

function getPrintableQuestions(questions = state.questions) {
  return questions.filter((q) => !q.asDescription && q.loaded !== false);
}

function renderPrintablePageSections(sections, columns, options = {}) {
  const canSpread = Boolean(options.balancedSpread) && sections.length === 1 && sections[0].type === "columns" && Number(options.maxHeight) > 0;
  return sections.map((s) => {
    if (s.type === "full") return s.html;
    return `<section class="final-questions columns-${columns}">${s.columns.map((c, colIdx) => {
      let colStyle = "";
      if (canSpread && c.length >= 2) {
        const used = Number(options.columnHeights?.[colIdx] || 0);
        const free = options.maxHeight - used - 10;
        if (free > 6 && used / options.maxHeight >= 0.35) {
          const extraGap = Math.min(22, Math.floor(free / (c.length - 1)));
          if (extraGap > 0) colStyle = ` style="gap:${extraGap}px"`;
        }
      }
      return `<div class="final-column"${colStyle}>${c.join("")}</div>`;
    }).join("")}</section>`;
  }).join("");
}

function indexOfShortestColumn(values) {
  return values.indexOf(Math.min(...values));
}

function updateDocumentPageSummary() {
  const pages = Array.from(els.finalPaper.querySelectorAll(".paper-page"));
  if (!pages.length) return;
  const rect = $(".doc-preview").getBoundingClientRect();
  const midpoint = rect.top + Math.min(rect.height / 2, 200);
  let current = 1;
  pages.forEach((page, index) => { if (page.getBoundingClientRect().top <= midpoint) current = index + 1; });
  els.docPageStatus.innerHTML = `Sayfa: <b>${current}</b> / ${pages.length}`;
  els.docInfoLine.textContent = `${pages.length} sayfa · ${els.paperSize.value.toUpperCase()}`;
}

function setDocumentZoom(value, announce = true) {
  state.docZoom = clamp(value, 0.15, 2);
  els.finalPaper.style.zoom = state.docZoom;
  els.finalPaper.style.transform = "none";
  if (announce) showToast(`Önizleme %${Math.round(state.docZoom * 100)}`);
}

function fitDocumentZoom() {
  setDocumentZoom(Math.min(1, ($(".doc-preview").clientWidth - 36) / getPaperLayoutMetrics().pageWidth), false);
}

function getDocumentExport() {
  const title = getDocumentTitle();
  const suffix = state.documentGroup ? `-${state.documentGroup}` : "";
  const filename = `${getSafeDocumentBaseName(title) || "sinav"}${suffix}.html`;
  const html = `<!doctype html><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${getExportStyles()}</style>${els.finalPaper.outerHTML}`;
  return { filename, html, title };
}

async function downloadDocumentPdf() {
  try {
    // Request the location while the original click still grants user activation.
    let handle = null;
    if (window.showSaveFilePicker) {
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: getDocumentExport().filename.replace(/\.html$/, ".pdf"),
          types: [{ description: "PDF sınav dokümanı", accept: { "application/pdf": [".pdf"] } }],
        });
      } catch (error) {
        if (error.name === "AbortError") throw error;
        console.warn("Native save dialog unavailable", error);
      }
    }
    setDocumentBusy(true);
    showToast("PDF hazırlanıyor");
    const { filename, pdfBytes } = await createDocumentPdfFile();
    if (handle) {
      let writable;
      try {
        writable = await handle.createWritable();
        await writable.write(new Blob([pdfBytes], { type: "application/pdf" }));
        await writable.close();
        showToast("PDF kaydedildi");
      } catch (error) {
        console.warn("PDF save failed; using browser download", error);
        if (writable) await writable.abort().catch(() => {});
        downloadFile(filename, "application/pdf", pdfBytes);
        showToast("Klasöre kaydedilemedi; PDF tarayıcıdan indiriliyor");
      }
    } else { downloadFile(filename, "application/pdf", pdfBytes); showToast("PDF indirildi"); }
  } catch (error) {
    if (error.name !== "AbortError") console.error(error);
    showToast(error.name === "AbortError" ? "Kaydetme iptal edildi" : `PDF kaydedilemedi: ${error.message || "Yeniden deneyin."}`);
  } finally { setDocumentBusy(false); }
}

async function createDocumentPdfFile() {
  if (state.pdfExportPromise) return state.pdfExportPromise;
  state.pdfExportPromise = (async () => {
    if (!window.html2canvas || !window.jspdf) throw new Error("PDF araçları yüklenemedi");
    const { title, filename: htmlName } = getDocumentExport();
    const filename = htmlName.replace(/\.html$/, ".pdf");
    const layout = getPaperLayoutMetrics();
    const targets = Array.from(els.finalPaper.querySelectorAll(".paper-page"));
    if (!targets.length) throw new Error("Önce kağıdı hazırlayın");
    const pdf = new window.jspdf.jsPDF({ orientation: els.orientation.value, unit: "mm", format: [layout.widthMm, layout.heightMm], compress: true });
    pdf.setProperties({ title, creator: "Aren Sınav Atölyesi" });
    for (let i = 0; i < targets.length; i++) {
      const canvas = await renderPaperElementToCanvas(targets[i]);
      if (i) pdf.addPage([layout.widthMm, layout.heightMm], els.orientation.value);
      pdf.addImage(canvas, "JPEG", 0, 0, layout.widthMm, layout.heightMm, undefined, "FAST");
      canvas.width = canvas.height = 1;
    }
    const pdfBytes = new Uint8Array(pdf.output("arraybuffer"));
    return { title, filename, pdfBytes, file: new File([pdfBytes], filename, { type: "application/pdf" }) };
  })().catch((error) => { state.pdfExportPromise = null; throw error; });
  return state.pdfExportPromise;
}

async function renderFinalPaperToCanvases() {
  const result = [];
  for (const page of els.finalPaper.querySelectorAll(".paper-page")) result.push(await renderPaperElementToCanvas(page));
  return result;
}

async function renderPaperElementToCanvas(paper) {
  await decodeDocumentImages(paper);
  const width = paper.offsetWidth;
  const height = paper.offsetHeight;
  const windowWidth = Math.max(1280, window.innerWidth);
  const windowHeight = Math.max(1200, height);
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${windowWidth}px;height:${windowHeight}px;border:0;pointer-events:none`;
  const loaded = new Promise((resolve) => { frame.onload = resolve; });
  frame.src = "about:blank";
  document.body.appendChild(frame);
  try {
    await loaded;
    const doc = frame.contentDocument;
    doc.documentElement.style.cssText = document.documentElement.style.cssText;
    const styles = doc.createElement("style");
    // Reuse the loaded rules so expired sessions cannot replace styles with a login page.
    styles.textContent = getExportStyles();
    doc.head.appendChild(styles);
    const wrapper = els.finalPaper.cloneNode(false);
    wrapper.style.transform = "none";
    wrapper.style.zoom = "1";
    const target = paper.cloneNode(true);
    target.style.boxShadow = "none";
    wrapper.appendChild(target);
    doc.body.appendChild(wrapper);
    await doc.fonts.ready;
    await decodeDocumentImages(target);
    return await html2canvas(target, { scale: 2, backgroundColor: "#ffffff", logging: false, width, height, windowWidth, windowHeight });
  } finally {
    frame.remove();
  }
}

async function decodeDocumentImages(root) {
  await Promise.all(Array.from(root.querySelectorAll("img"), async (image) => {
    try {
      await image.decode();
    } catch (error) {
      throw new Error(`${image.alt || "Soru"} görseli açılamadı. İlgili görseli yeniden yükleyin.`, { cause: error });
    }
  }));
}

function loadImageFromSrc(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Soru görseli PDF'e eklenemedi"));
    image.src = src;
  });
}


function getSafeDocumentBaseName(title) {
  return title
    .toLowerCase()
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getExportStyles() {
  return Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules || [])
          .map((rule) => rule.cssText)
          .join("\n");
      } catch (error) {
        return "";
      }
    })
    .join("\n");
}

async function shareAppLink() {
  const title = "Aren Sınav Atölyesi — Ücretsiz Online Test ve Yazılı Hazırlama";
  const text = "PDF'den tek tıkla soru kırpıp saniyeler içinde yazılı, yaprak test ve optik form hazırlayabileceğin ücretsiz araç:";
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: PUBLIC_APP_URL });
      return;
    } catch (error) {
      if (error?.name === "AbortError") return;
      console.warn("App share fallback", error);
    }
  }
  const shareCopy = `${text} ${PUBLIC_APP_URL}`;
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareCopy);
      copied = true;
    } catch {}
  }
  if (!copied) {
    const helper = document.createElement("textarea");
    helper.value = shareCopy;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.select();
    try { copied = document.execCommand("copy"); } catch {}
    helper.remove();
  }
  showToast(copied ? "Bağlantı kopyalandı! Zümre grubunda paylaşabilirsin" : PUBLIC_APP_URL);
}

function openEmailShareModal() {
  const { filename, title } = getDocumentExport();
  els.emailSubject.value = `${title} sınav dokümanı`;
  els.emailMessage.value = `Merhaba,\n\nHazırlanan sınav dokümanını paylaşıyorum.\n\nDosya: ${filename}`;
  els.emailFileName.textContent = `${filename} paylaşılacak`;
  openModal(els.emailModal);
}

async function shareDocumentByEmail() {
  const { filename, html, title } = getDocumentExport();
  const subject = els.emailSubject.value.trim() || `${title} sınav dokümanı`;
  const message = els.emailMessage.value.trim() || "Hazırlanan sınav dokümanını paylaşıyorum.";
  const file = new File([html], filename, { type: "text/html" });

  if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
    try {
      await navigator.share({ title: subject, text: message, files: [file] });
      showToast("Paylaşım penceresi açıldı");
      closeModal(els.emailModal);
      return;
    } catch (error) {
      if (error?.name === "AbortError") {
        showToast("Paylaşım iptal edildi");
        return;
      }
      console.warn("share fallback", error);
    }
  }

  openMailClient();
}

async function sharePdfByEmail() {
  try {
    showToast("PDF paylaşım için hazırlanıyor");
    const { filename, file, title } = await createDocumentPdfFile();
    const subject = `${title} sınav dokümanı`;
    const message = `Merhaba,\n\nPDF sınav dokümanını paylaşıyorum.\n\nDosya: ${filename}`;

    if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
      await navigator.share({ title: subject, text: message, files: [file] });
      showToast("PDF paylaşım penceresi açıldı");
      return;
    }

    openMailClientWithValues(
      "",
      subject,
      `${message}\n\nNot: Tarayıcı PDF ekini otomatik ekleyemedi. PDF'i önce "Bilgisayarıma indir" ile kaydedip e-postaya ekleyebilirsin.`
    );
    showToast("E-posta açıldı; PDF'i ek olarak seç");
  } catch (error) {
    if (error?.name === "AbortError") {
      showToast("Paylaşım iptal edildi");
      return;
    }
    console.error(error);
    showToast("PDF paylaşımı başlatılamadı");
  }
}

function openMailClient() {
  const to = els.emailTo.value.trim();
  const subject = els.emailSubject.value.trim() || "Sınav dokümanı";
  const message = els.emailMessage.value.trim() || "Hazırlanan sınav dokümanını paylaşıyorum.";
  const body = `${message}\n\nNot: Dosyayı e-postaya eklemek için önce "Bilgisayarıma indir" ile kaydedebilirsin.`;
  openMailClientWithValues(to, subject, body);
}

function openMailClientWithValues(to, subject, body) {
  window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

async function exportQuestionPackage() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    examKind: state.examKind,
    fields: collectFields(),
    settings: state.settings,
    sections: state.sections,
    questions: state.questions,
  };
  const saved = await saveFileAs("soru-paketi.json", "application/json", JSON.stringify(payload), {
    description: "Soru paketi",
    accept: { "application/json": [".json"] },
  });
  if (saved) saveLocalDraft();
}

function openWorkspaceDraftDb() {
  if (!window.indexedDB) return Promise.reject(new Error("IndexedDB kullanılamıyor"));
  if (!workspaceDraftDbPromise) {
    workspaceDraftDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(workspaceDraftDbName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("drafts")) {
          request.result.createObjectStore("drafts", { keyPath: "id" });
        }
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close();
          workspaceDraftDbPromise = null;
        };
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Taslak deposu başka sekmede açık"));
    }).catch((error) => {
      workspaceDraftDbPromise = null;
      throw error;
    });
  }
  return workspaceDraftDbPromise;
}

async function workspaceDraftTransaction(mode, operation) {
  const db = await openWorkspaceDraftDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("drafts", mode);
    const request = operation(transaction.objectStore("drafts"));
    let result;
    request.onsuccess = () => { result = request.result; };
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function buildWorkspaceDraftPayload() {
  return JSON.parse(JSON.stringify({
    version: 2,
    updatedAt: Date.now(),
    examKind: state.examKind,
    fields: collectFields(),
    settings: state.settings,
    sections: state.sections,
    questions: state.questions,
  }));
}

async function persistWorkspaceDraftNow() {
  clearTimeout(workspaceSaveTimer);
  workspaceSaveTimer = null;
  const payload = buildWorkspaceDraftPayload();
  try {
    localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch (error) {
    try { localStorage.removeItem(storageKey); } catch {}
    console.warn("Local draft storage unavailable", error);
  }
  try {
    await workspaceDraftTransaction("readwrite", (store) => store.put({ id: "current", ...payload }));
  } catch (error) {
    console.warn("IndexedDB workspace draft could not be saved", error);
  }
}

function scheduleWorkspaceAutoSave() {
  if (!workspaceAutoSaveReady) return;
  clearTimeout(workspaceSaveTimer);
  workspaceSaveTimer = setTimeout(() => { void persistWorkspaceDraftNow(); }, 180);
}

async function readStoredWorkspaceDraft() {
  try {
    const stored = await workspaceDraftTransaction("readonly", (store) => store.get("current"));
    if (stored && typeof stored === "object") return stored;
  } catch (error) {
    console.warn("IndexedDB workspace draft unavailable", error);
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw);
  } catch (error) {
    console.warn("Local draft storage read failed", error);
  }
  return null;
}

async function clearStoredWorkspaceDraft() {
  clearTimeout(workspaceSaveTimer);
  workspaceSaveTimer = null;
  try { localStorage.removeItem(storageKey); } catch {}
  try {
    await workspaceDraftTransaction("readwrite", (store) => store.delete("current"));
  } catch {}
}

async function restoreWorkspaceDraft() {
  const draft = await readStoredWorkspaceDraft();
  if (!draft || typeof draft !== "object") return false;
  const hasQuestions = Array.isArray(draft.questions) && draft.questions.length > 0;
  const hasFields = draft.fields && Object.values(draft.fields).some((v) => typeof v === "string" && v.trim() !== "");
  if (!hasQuestions && !hasFields && !draft.examKind) return false;
  applyDraft(draft, { preserveLoadedFlags: true, skipAutoSave: true });
  return true;
}

function saveLocalDraft() {
  void persistWorkspaceDraftNow();
}

async function importQuestionPackage(event) {
  const file = event.target.files?.[0];
  if (!file) {
    await loadLocalDraft();
    return;
  }
  try {
    const text = await file.text();
    applyDraft(JSON.parse(text));
    showToast("Soru paketi yüklendi");
  } catch (error) {
    console.error(error);
    showToast("Kayıt dosyası okunamadı");
  }
  event.target.value = "";
}

async function loadLocalDraft() {
  const draft = await readStoredWorkspaceDraft();
  if (!draft) {
    showToast("Kayıtlı taslak yok");
    return;
  }
  applyDraft(draft);
  showToast("Taslak geri yüklendi");
}

function applyDraft(draft, options = {}) {
  const prevAutoSaveReady = workspaceAutoSaveReady;
  if (options.skipAutoSave) workspaceAutoSaveReady = false;
  try {
    state.selectedQuestionIds.clear();
    state.selectionAnchorId = null;
    state.moveArmedQuestionId = null;
    state.examKind = draft.examKind || "written";
    state.questions = Array.isArray(draft.questions) ? draft.questions : [];
    state.sections = Array.isArray(draft.sections)
      ? draft.sections
      : [{ id: "default-section", start: 0, title: "", resetNumbering: false, newPage: false }];
    const settings = draft.settings || {};
    state.settings = {
      ...state.settings, ...settings,
      margins: { ...state.settings.margins, ...settings.margins },
      watermark: { ...state.settings.watermark, ...settings.watermark },
      printOptions: { ...state.settings.printOptions, ...settings.printOptions },
      customOptic: { ...defaultCustomOptic(), ...(settings.customOptic || {}) },
    };
    state.questions.forEach((question) => {
      question.loaded = options.preserveLoadedFlags ? question.loaded !== false : true;
    });
    normalizeWorkspaceState();
    if (els.autoFitMode) els.autoFitMode.value = "standard";
    fillFields(draft.fields || {});
    if (els.docAutoFitSelect && els.autoFitMode) els.docAutoFitSelect.value = els.autoFitMode.value;
    els.questionGapToggle.checked = state.settings.globalGap > 0 || els.questionGapToggle.checked;
    els.watermarkToggle.checked = Boolean(state.settings.watermark?.enabled);
    updateCustomOpticUi();
    applyExamMode();
    updateMarginLabels();
    setAccentColor(state.settings.accentColor || "#0f2f57");
    renderQuestionGrid();
    updateBadges();
  } finally {
    if (options.skipAutoSave) workspaceAutoSaveReady = prevAutoSaveReady;
  }
  if (!options.skipAutoSave) scheduleWorkspaceAutoSave();
}

function collectFields() {
  return {
    testTitle: els.testTitle.value,
    schoolName: els.schoolName.value,
    pageLayout: getPageLayout(),
    autoFitMode: els.autoFitMode?.value || "standard",
    writtenType: els.writtenType.value,
    customExamTitle: els.customExamTitle.value,
    teacherName: els.teacherName.value,
    descriptionField: els.descriptionField.value,
    className: els.className.value,
    groupName: els.groupName.value,
    includeTeacher: els.includeTeacher.checked,
    includeAnswerKey: els.includeAnswerKey.checked,
    includeOptic: els.includeOptic.checked,
    questionGapToggle: els.questionGapToggle.checked,
    smartLayout: els.smartLayout.checked,
    columnCount: els.columnCount.value,
    paperSize: els.paperSize.value,
    orientation: els.orientation.value,
  };
}

function fillFields(fields) {
  Object.entries(fields).forEach(([key, value]) => {
    if (!els[key]) return;
    if (typeof value === "boolean") els[key].checked = value;
    else els[key].value = value;
  });
  updateLayoutPreviewSelection();
}

function updateBadges() {
  const pdfCount = state.pdfs.length;
  els.cropBadge.textContent = pdfCount;
  els.cropBadge.classList.toggle("hidden", pdfCount === 0);
  els.pdfQuestionTotal.textContent = `Toplam Soru: ${getPrintableQuestions().length}`;
}

function openModal(modal) {
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  refreshIcons();
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  if (modal === els.cropTextModal) state.pendingCropTextPoint = null;
  if (modal === els.watermarkModal) els.watermarkToggle.checked = state.settings.watermark.enabled;
}

function findQuestion(id) {
  return state.questions.find((question) => question.id === id);
}

function getQuestionNumber(id) {
  const question = findQuestion(id);
  if (!question || question.asDescription) return "";
  return getQuestionNumberMap().get(id) || "";
}

function relativeToCanvasBox(box) {
  return {
    x: box.x * els.pdfCanvas.width,
    y: box.y * els.pdfCanvas.height,
    width: box.width * els.pdfCanvas.width,
    height: box.height * els.pdfCanvas.height,
  };
}

function canvasToRelativeBox(box) {
  return {
    x: box.x / els.pdfCanvas.width,
    y: box.y / els.pdfCanvas.height,
    width: box.width / els.pdfCanvas.width,
    height: box.height / els.pdfCanvas.height,
  };
}

function htmlQuestionToCanvas(html) {
  const canvas = document.createElement("canvas");
  canvas.width = 680;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#111";
  ctx.font = "18px Arial";
  const text = stripHtml(html).slice(0, 360);
  wrapText(ctx, text, 24, 42, 620, 28);
  return canvas;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  let line = "";
  words.forEach((word) => {
    const testLine = `${line}${word} `;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = `${word} `;
      y += lineHeight;
    } else {
      line = testLine;
    }
  });
  ctx.fillText(line, x, y);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function downloadFile(filename, type, content) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function saveFileAs(filename, type, content, options = {}) {
  const blob = new Blob([content], { type });
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: options.description || "Dosya",
            accept: options.accept || { [type]: [] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      showToast("Dosya kaydedildi");
      return true;
    } catch (error) {
      if (error?.name === "AbortError") {
        showToast("Kaydetme iptal edildi");
        return false;
      }
      console.warn("save picker fallback", error);
    }
  }

  downloadFile(filename, type, content);
  showToast("Dosya indirildi");
  return true;
}

function openFilePicker(input) {
  if (!input) return;
  if (typeof input.showPicker === "function") {
    try {
      input.showPicker();
      return;
    } catch (error) {
      console.warn("showPicker fallback", error);
    }
  }
  input.click();
}

function makeId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent || div.innerText || "";
}

function formatDecimal(value) {
  return String(value).replace(".", ",");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.add("hidden"), 2500);
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function isNewFeaturePromoActive(nowMs = Date.now()) {
  return nowMs <= NEW_FEATURE_EXPIRES_AT;
}

function applyNewFeaturePromoState(nowMs = Date.now()) {
  document.body.classList.toggle("promo-expired", !isNewFeaturePromoActive(nowMs));
}

function selectWhatsNewTab(tab) {
  const valid = ["autodetect", "autofit", "customoptic"].includes(tab) ? tab : "autodetect";
  $$("[data-whats-new-select]").forEach((btn) => {
    const active = btn.dataset.whatsNewSelect === valid;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  $$("[data-whats-new-pane]").forEach((pane) => {
    const active = pane.dataset.whatsNewPane === valid;
    pane.hidden = !active;
    pane.classList.toggle("active", active);
    if (active) {
      const stage = pane.querySelector(".whats-new-stage");
      if (stage) {
        const clone = stage.cloneNode(true);
        stage.replaceWith(clone);
      }
    }
  });
}

function openWhatsNewModal(tab = "autodetect") {
  if (!els.whatsNewModal) return;
  selectWhatsNewTab(tab);
  openModal(els.whatsNewModal);
}

function maybeShowWhatsNew({ force = false } = {}) {
  if (!els.whatsNewModal) return;
  if (!force) {
    if (!isNewFeaturePromoActive()) return;
    if (navigator.webdriver) return;
    if (window.self !== window.top) return;
    try {
      if (localStorage.getItem(WHATS_NEW_DISMISSED_KEY) === "1") return;
      if (sessionStorage.getItem(WHATS_NEW_SESSION_KEY) === "1") return;
    } catch {}
  }
  openWhatsNewModal("autodetect");
}

function updateCustomOpticUi() {
  if (!els.opticCustomPanel) return;
  const co = state.settings.customOptic || defaultCustomOptic();
  state.settings.customOptic = { ...defaultCustomOptic(), ...co };
  const enabled = els.includeOptic.checked;
  els.opticCustomPanel.classList.toggle("hidden", !enabled);
  const isCustom = state.settings.customOptic.mode === "custom";
  $$("[data-optic-mode]").forEach((btn) => {
    const active = btn.dataset.opticMode === state.settings.customOptic.mode;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  els.opticCustomControls?.classList.toggle("hidden", !isCustom);
  const hasSrc = Boolean(state.settings.customOptic.src);
  els.opticPreviewCard?.classList.toggle("hidden", !hasSrc);
  if (els.opticPreviewImg) {
    if (hasSrc) els.opticPreviewImg.src = state.settings.customOptic.src;
    else els.opticPreviewImg.removeAttribute("src");
  }
  if (els.opticPreviewName) els.opticPreviewName.textContent = state.settings.customOptic.name || "optik-form.png";
  if (els.opticUploadLabel) els.opticUploadLabel.textContent = hasSrc ? "Optik formu değiştir" : "Optik form seç (PNG, JPG, PDF)";
  if (els.opticPlacement) els.opticPlacement.value = state.settings.customOptic.placement || "inline";
  const widthPercent = clamp(Number(state.settings.customOptic.widthPercent) || 100, 35, 100);
  if (els.opticWidthRange) els.opticWidthRange.value = String(widthPercent);
  if (els.opticWidthLabel) els.opticWidthLabel.textContent = `%${widthPercent}`;
  scheduleWorkspaceAutoSave();
}

async function loadCustomOpticFile(file) {
  try {
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    let src = "";
    if (isPdf) {
      if (!window.pdfjsLib) throw new Error("PDF görüntüleyici yüklenemedi");
      const doc = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      try {
        const page = await doc.getPage(1);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        src = canvas.toDataURL("image/png");
      } finally {
        await doc.destroy();
      }
    } else {
      src = await fileToDataUrl(file);
      await loadImageFromSrc(src);
    }
    state.settings.customOptic = {
      ...defaultCustomOptic(),
      ...state.settings.customOptic,
      mode: "custom",
      src,
      name: file.name || "optik-form.png",
    };
    els.includeOptic.checked = true;
    updateCustomOpticUi();
    showToast("Özel optik form yüklendi");
  } catch (error) {
    console.error(error);
    showToast("Optik form dosyası açılamadı");
  }
}

function autoDetectPageQuestions() {
  const pdf = getCurrentPdf();
  const canvas = els.pdfCanvas;
  if (!pdf || !canvas || !canvas.width || !canvas.height) {
    showToast("Önce bir PDF veya soru görseli açın");
    return 0;
  }
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  const { data } = ctx.getImageData(0, 0, w, h);

  const isInk = (x, y) => {
    const i = (y * w + x) * 4;
    if (data[i + 3] < 20) return false;
    return data[i] < 235 || data[i + 1] < 235 || data[i + 2] < 235;
  };

  // Detect optional full-width horizontal header/footer rules.
  let scanTop = 0;
  let scanBottom = h - 1;
  const headerLimit = Math.floor(h * 0.12);
  const footerStart = Math.floor(h * 0.92);
  for (let y = 0; y < headerLimit; y += 1) {
    let rowInk = 0;
    for (let x = 0; x < w; x += 2) if (isInk(x, y)) rowInk += 2;
    if (rowInk / w > 0.80) scanTop = Math.min(headerLimit, y + 6);
  }
  for (let y = h - 1; y >= footerStart; y -= 1) {
    let rowInk = 0;
    for (let x = 0; x < w; x += 2) if (isInk(x, y)) rowInk += 2;
    if (rowInk / w > 0.80) scanBottom = Math.max(footerStart, y - 6);
  }
  if (scanBottom - scanTop < h * 0.2) { scanTop = 0; scanBottom = h - 1; }
  const scanH = scanBottom - scanTop + 1;

  // Vertical ink projection to detect 1-column vs 2-column layout.
  const colInk = new Float32Array(w);
  for (let x = 0; x < w; x += 1) {
    let count = 0;
    for (let y = scanTop; y <= scanBottom; y += 2) if (isInk(x, y)) count += 1;
    colInk[x] = count / Math.max(1, Math.ceil(scanH / 2));
  }

  let totalLeft = 0;
  let totalRight = 0;
  const midStart = Math.floor(w * 0.38);
  const midEnd = Math.floor(w * 0.62);
  for (let x = 0; x < midStart; x += 1) totalLeft += colInk[x];
  for (let x = midEnd; x < w; x += 1) totalRight += colInk[x];
  const hasBothSides = totalLeft / Math.max(1, midStart) > 0.004 && totalRight / Math.max(1, w - midEnd) > 0.004;

  let splitRange = null;
  if (hasBothSides) {
    const minFlank = Math.max(6, Math.floor(w * 0.008));
    const maxDividerW = Math.max(12, Math.round(w * 0.02));
    const whiteRuns = [];
    let runStart = -1;
    for (let x = midStart; x <= midEnd; x += 1) {
      if (colInk[x] < 0.018) {
        if (runStart < 0) runStart = x;
      } else if (runStart >= 0) {
        if (x - runStart >= minFlank) whiteRuns.push({ start: runStart, end: x - 1, len: x - runStart });
        runStart = -1;
      }
    }
    if (runStart >= 0 && midEnd - runStart + 1 >= minFlank) {
      whiteRuns.push({ start: runStart, end: midEnd, len: midEnd - runStart + 1 });
    }

    // Case 1: two white gutters separated by a central vertical divider (solid, zoomed, dashed, or dotted).
    let bestPair = null;
    for (let i = 0; i + 1 < whiteRuns.length; i += 1) {
      const leftG = whiteRuns[i];
      const rightG = whiteRuns[i + 1];
      const stripW = rightG.start - leftG.end - 1;
      const stripCenter = (leftG.end + rightG.start) / 2;
      if (stripW >= 1 && stripW <= maxDividerW && stripCenter >= w * 0.42 && stripCenter <= w * 0.58) {
        const dist = Math.abs(stripCenter - w / 2);
        if (!bestPair || dist < bestPair.dist) bestPair = { leftEnd: leftG.end, rightStart: rightG.start, dist };
      }
    }
    if (bestPair) {
      splitRange = [
        [0, Math.max(0, bestPair.leftEnd - 1)],
        [Math.min(w - 1, bestPair.rightStart + 1), w - 1],
      ];
    } else {
      // Case 2: single wide white central gutter with no divider line.
      const bestGutter = whiteRuns.reduce((best, r) => (!best || r.len > best.len ? r : best), null);
      if (bestGutter && bestGutter.len >= Math.max(10, Math.floor(w * 0.02))) {
        const mid = Math.floor((bestGutter.start + bestGutter.end) / 2);
        splitRange = [
          [0, Math.max(0, mid - 2)],
          [Math.min(w - 1, mid + 2), w - 1],
        ];
      }
    }
  }

  const columns = splitRange || [[0, w - 1]];
  const minGap = clamp(Math.round(h * 0.022), 12, 80);
  const minBlockH = Math.max(20, Math.round(h * 0.028));
  const orphanMaxH = Math.round(h * 0.022);
  const orphanMergeGap = Math.round(h * 0.045);
  const detectedBoxes = [];

  for (const [colLeft, colRight] of columns) {
    const colW = colRight - colLeft + 1;
    if (colW < 40) continue;
    const rawBands = [];
    let inBand = false;
    let bandStart = 0;
    let emptyRun = 0;
    let lastInkY = 0;
    for (let y = scanTop; y <= scanBottom; y += 1) {
      let rowHasInk = false;
      for (let x = colLeft; x <= colRight; x += 2) {
        if (isInk(x, y)) { rowHasInk = true; break; }
      }
      if (rowHasInk) {
        if (!inBand) { inBand = true; bandStart = y; }
        lastInkY = y;
        emptyRun = 0;
      } else if (inBand) {
        emptyRun += 1;
        if (emptyRun >= minGap) {
          rawBands.push([bandStart, lastInkY]);
          inBand = false;
          emptyRun = 0;
        }
      }
    }
    if (inBand) rawBands.push([bandStart, lastInkY]);

    // Merge tiny orphan header lines into the block immediately beneath them.
    const merged = [];
    for (let i = 0; i < rawBands.length; i += 1) {
      const [top, bottom] = rawBands[i];
      const bandH = bottom - top + 1;
      if (bandH < orphanMaxH && i + 1 < rawBands.length && rawBands[i + 1][0] - bottom <= orphanMergeGap) {
        rawBands[i + 1] = [top, rawBands[i + 1][1]];
      } else if (bandH >= minBlockH) {
        merged.push([top, bottom]);
      }
    }

    // Tighten horizontal bounds around real ink.
    for (const [top, bottom] of merged) {
      let minX = colRight;
      let maxX = colLeft;
      let inkCount = 0;
      for (let y = top; y <= bottom; y += 1) {
        for (let x = colLeft; x <= colRight; x += 1) {
          if (isInk(x, y)) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            inkCount += 1;
          }
        }
      }
      if (maxX <= minX || inkCount < 40) continue;
      const pad = 6;
      const bx = Math.max(0, minX - pad);
      const by = Math.max(0, top - pad);
      const br = Math.min(w, maxX + pad);
      const bb = Math.min(h, bottom + pad);
      detectedBoxes.push({ x: bx, y: by, width: br - bx, height: bb - by });
    }
  }

  // Deduplicate against already cropped questions on the same page.
  const existingOnPage = state.questions.filter((q) => q.pdfId === pdf.id && q.page === pdf.page);
  let added = 0;
  for (const box of detectedBoxes) {
    const relBox = canvasToRelativeBox(box);
    const isDuplicate = existingOnPage.some((q) => {
      const eb = q.box;
      if (!eb) return false;
      const ix = Math.max(0, Math.min(relBox.x + relBox.width, eb.x + eb.width) - Math.max(relBox.x, eb.x));
      const iy = Math.max(0, Math.min(relBox.y + relBox.height, eb.y + eb.height) - Math.max(relBox.y, eb.y));
      const inter = ix * iy;
      const minArea = Math.min(relBox.width * relBox.height, eb.width * eb.height);
      return minArea > 0 && inter / minArea > 0.5;
    });
    if (isDuplicate) continue;
    const crop = cropCanvas(canvas, box);
    const trimmed = state.cropTrim ? trimCanvas(crop) : crop;
    const question = {
      id: makeId(),
      kind: "image",
      src: trimmed.toDataURL("image/png"),
      source: pdf.name,
      answer: "",
      loaded: false,
      expanded: false,
      asDescription: false,
      bottomGap: 0,
      customGap: false,
      pdfId: pdf.id,
      page: pdf.page,
      box: relBox,
      cropEdits: [],
      imageEdits: [],
      createdAt: new Date().toISOString(),
    };
    state.questions.push(question);
    existingOnPage.push(question);
    added += 1;
  }

  if (added > 0) {
    renderPdfOverlays();
    renderQuestionGrid();
    updateBadges();
    showToast(`${added} soru otomatik seçildi`);
  } else {
    showToast(detectedBoxes.length ? "Bu sayfadaki sorular zaten seçili" : "Yeni soru bloğu bulunamadı");
  }
  return added;
}

window.__workspaceInitPromise = init();
