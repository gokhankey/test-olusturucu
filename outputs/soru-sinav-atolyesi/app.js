const storageKey = "soru-sinav-atolyesi-draft-v2";
const cropSourceDbName = "aren-academy-testmaker-crop-sources";
let cropSourceDbPromise;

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
  cropToolSizes: { erase: 12, pen: 3, text: 18 },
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
  imageTarget: "question",
  settings: {
    accentColor: "#0f2f57",
    globalGap: 0,
    margins: { top: 1.5, bottom: 1.5, left: 1.5, right: 1.5 },
    watermark: { enabled: false, type: "text", text: "", image: "", opacity: 20, size: 90, angle: 45, color: "#000000" },
    printOptions: { lineTextToggle: false, lineTextValue: "", compactMeta: false, preserveTitleCase: false, centerMeta: false, negativeWatermark: false, hideBooklet: false },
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
  toolsMenuBtn: $("#toolsMenuBtn"),
  toolsDropdown: $("#toolsDropdown"),
  insertEquationBtn: $("#insertEquationBtn"),
  openDrawingBtn: $("#openDrawingBtn"),
  wordCountBtn: $("#wordCountBtn"),
  questionEditor: $("#questionEditor"),
  editorFont: $("#editorFont"),
  editorSize: $("#editorSize"),
  insertImageBtn: $("#insertImageBtn"),
  insertTableBtn: $("#insertTableBtn"),
  insertSigmaBtn: $("#insertSigmaBtn"),
  insertOmegaBtn: $("#insertOmegaBtn"),
  insertSymbolBtn: $("#insertSymbolBtn"),
  editorQuestionType: $("#editorQuestionType"),
  uploadEditorQuestionBtn: $("#uploadEditorQuestionBtn"),
  drawingModal: $("#drawingModal"),
  drawingCanvas: $("#drawingCanvas"),
  drawingHint: $("#drawingHint"),
  moreDrawingBtn: $("#moreDrawingBtn"),
  moreDrawingModal: $("#moreDrawingModal"),
  closeMoreDrawingBtn: $("#closeMoreDrawingBtn"),
  insertDrawingBtn: $("#insertDrawingBtn"),
  closeDrawingBtn: $("#closeDrawingBtn"),
  documentModal: $("#documentModal"),
  closeDocumentBtn: $("#closeDocumentBtn"),
  finalPaper: $("#finalPaper"),
  docName: $("#docName"),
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

async function init() {
  if (els.logoutLink) els.logoutLink.hidden = !window.location.pathname.startsWith("/app/");
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "./vendor/pdf.worker.min.js";
  }

  bindEvents();
  updateCropModeUi();
  applyExamMode();
  renderQuestionGrid();
  updateBadges();
  redrawDrawingCanvas();
  refreshIcons();
  await restoreCropSources();
  updateBadges();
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
  els.cropToolColor.addEventListener("input", () => { state.cropToolColor = els.cropToolColor.value; });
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

  els.closeEditorBtn.addEventListener("click", () => closeModal(els.editorModal));
  els.toolsMenuBtn.addEventListener("click", () => els.toolsDropdown.classList.toggle("hidden"));
  els.insertEquationBtn.addEventListener("click", () => {
    const value = prompt("Denklem", "√x");
    if (value) insertEditorHtml(`<span class="math-expression">${escapeHtml(value)}</span>`);
    els.toolsDropdown.classList.add("hidden");
  });
  els.openDrawingBtn.addEventListener("click", () => {
    els.toolsDropdown.classList.add("hidden");
    redrawDrawingCanvas();
    openModal(els.drawingModal);
  });
  els.wordCountBtn.addEventListener("click", () => {
    const text = stripHtml(els.questionEditor.innerHTML).trim();
    const count = text ? text.split(/\s+/).length : 0;
    showToast(`${count} kelime`);
    els.toolsDropdown.classList.add("hidden");
  });
  els.editorModal.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("click", () => document.execCommand(button.dataset.command, false, null));
  });
  els.editorFont.addEventListener("change", () => document.execCommand("fontName", false, els.editorFont.value));
  els.editorSize.addEventListener("change", () => {
    const px = Number.parseInt(els.editorSize.value, 10) || 12;
    document.execCommand("fontSize", false, "3");
    els.questionEditor.querySelectorAll("font[size='3']").forEach((font) => {
      font.removeAttribute("size");
      font.style.fontSize = `${px}px`;
    });
  });
  els.insertImageBtn.addEventListener("click", () => {
    state.imageTarget = "editor";
    openFilePicker(els.imageInput);
  });
  els.insertTableBtn.addEventListener("click", () => {
    insertEditorHtml(
      '<table class="editor-insert-table"><tr><td></td><td></td></tr><tr><td></td><td></td></tr></table>',
    );
  });
  els.insertSigmaBtn.addEventListener("click", () => insertEditorHtml("Σ"));
  els.insertOmegaBtn.addEventListener("click", () => insertEditorHtml("Ω"));
  els.insertSymbolBtn.addEventListener("click", () => insertEditorHtml("☺"));
  els.uploadEditorQuestionBtn.addEventListener("click", uploadEditorQuestion);

  els.drawingModal.querySelectorAll("[data-tool]").forEach((button) => {
    button.addEventListener("click", () => setDrawingTool(button.dataset.tool));
  });
  els.moreDrawingBtn.addEventListener("click", () => els.moreDrawingModal.classList.remove("hidden"));
  els.closeMoreDrawingBtn.addEventListener("click", () => els.moreDrawingModal.classList.add("hidden"));
  els.closeDrawingBtn.addEventListener("click", () => closeModal(els.drawingModal));
  els.insertDrawingBtn.addEventListener("click", insertDrawingIntoEditor);
  els.drawingCanvas.addEventListener("pointerdown", startDrawing);
  els.drawingCanvas.addEventListener("pointermove", moveDrawing);
  els.drawingCanvas.addEventListener("pointerup", finishDrawing);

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
  els.questionGrid.addEventListener("dragstart", (event) => event.preventDefault());
  window.addEventListener("pointermove", moveQuestionPointer);
  window.addEventListener("pointerup", finishQuestionMove);
  window.addEventListener("pointercancel", finishQuestionMove);
  els.questionGrid.addEventListener("dragover", handleQuestionDragOver);
  els.questionGrid.addEventListener("drop", handleQuestionDrop);
  els.questionGrid.addEventListener("dragend", clearQuestionDragState);
  $(".work-area").addEventListener("dragover", (event) => event.preventDefault());
  $(".work-area").addEventListener("drop", handleDrop);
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
}

function setCropMode(mode) {
  if (["erase", "pen", "text"].includes(mode) && (!state.editingCropId || !normalizedSelection())) {
    showToast("Düzenlemek için sorudaki kaleme bas");
    return;
  }
  state.cropMode = mode;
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
  const minimum = state.cropMode === "text" ? 8 : 1;
  const maximum = state.cropMode === "pen" ? 24 : 72;
  const size = clamp(Math.round(Number(value) || minimum), minimum, maximum);
  state.cropToolSizes[state.cropMode] = size;
  els.cropToolSize.value = String(size);
  els.cropToolSizeValue.value = String(size);
  els.cropToolSize.parentElement.style.setProperty("--crop-progress", `${100 * (size - minimum) / (maximum - minimum)}%`);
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
  state.cropMode = "select";
  state.editingCropId = id;
  updateCropModeUi();
  const box = relativeToCanvasBox(question.box);
  state.selection = { startX: box.x, startY: box.y, endX: box.x + box.width, endY: box.y + box.height };
  state.cropGesture = null;
  state.cropEdits = structuredClone(question.cropEdits || (question.erasureStrokes || []).map((stroke) => ({ ...stroke, type: "erase" })));
  state.selectedCropText = null;
  state.selectedAnswer = question.answer || "";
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
    state.imageEditor.mode = button.dataset.imageMode;
    state.imageEditor.selectedText = null;
    updateQuestionImageEditor();
  }));
  els.questionImageSize.addEventListener('input', () => {
    if (!state.imageEditor) return;
    state.imageEditor.sizes[state.imageEditor.mode] = Number(els.questionImageSize.value);
    els.questionImageSizeValue.textContent = els.questionImageSize.value;
  });
  els.questionImageColor.addEventListener('input', () => {
    if (state.imageEditor) state.imageEditor.color = els.questionImageColor.value;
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
    mode: 'pen',
    sizes: { erase: 12, pen: 3, text: 18 },
    color: '#17283b',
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
      document.execCommand("insertHTML", false, `<img src="${src}" style="max-width:100%;display:block;margin:8px 0" />`);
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

function renderQuestionGrid() {
  normalizeWorkspaceState();
  const count = state.questions.filter((q) => q.loaded !== false).length;
  els.emptyState.classList.toggle("hidden", count > 0);
  els.floatingDock.classList.toggle("hidden", count === 0);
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
  els.questionGrid.querySelectorAll("[data-select-question]").forEach((input) => {
    input.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleQuestionSelection(input.closest(".question-card").dataset.id, event.shiftKey, input.checked);
    });
  });

  updateQuestionSelection();
  refreshIcons();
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
    <article class="question-card ${question.expanded ? "wide-print" : ""} ${question.asDescription ? "is-description" : ""}" data-id="${question.id}" data-index="${index}" aria-label="${escapeHtml(number ? `${number}. soru` : "Açıklama")}" style="--question-gap:${getQuestionGap(question)}mm">
      <input class="question-select" data-select-question type="checkbox" aria-label="${escapeHtml(number ? `${number}. soruyu seç` : "Açıklamayı seç")}" ${state.selectedQuestionIds.has(question.id) ? "checked" : ""} />
      <div class="card-tools">
        <button type="button" data-card-action="split" title="Testi bu sorudan itibaren ayır"><i data-lucide="separator-horizontal"></i></button>
        <button type="button" class="${question.expanded ? "active" : ""}" data-card-action="expand" title="${question.expanded ? "Kağıtta geniş basılacak" : "Soruyu Genişlet"}"><i data-lucide="move-horizontal"></i></button>
        <button type="button" class="${question.asDescription ? "active" : ""}" data-card-action="description" title="${question.asDescription ? "Açıklama olarak basılacak" : "Açıklama olarak ekle"}"><i data-lucide="message-square"></i></button>
        <button type="button" class="gap-tool ${question.customGap ? "active" : ""}" data-card-action="gap" title="Soru altına boşluk ekle"><i data-lucide="chevron-up"></i><i data-lucide="chevron-down"></i></button>
        <button type="button" class="${getQuestionHeightPercent(question) !== 100 ? "active" : ""}" data-card-action="height" title="Soru yüksekliği" aria-label="Soru yüksekliği"><i data-lucide="move-vertical"></i></button>
        ${question.kind === "image" ? `<button type="button" data-card-action="edit-image" title="Görseli düzenle" aria-label="Görseli düzenle"><i data-lucide="pencil"></i></button>` : ""}
      </div>
      <div class="card-top-tools">
        <button type="button" data-card-action="move-previous" title="Önceki sıraya taşı" aria-label="Önceki sıraya taşı" ${canMovePrevious ? "" : "disabled"}><i data-lucide="arrow-left"></i></button>
        <button type="button" data-card-action="move-next" title="Sonraki sıraya taşı" aria-label="Sonraki sıraya taşı" ${canMoveNext ? "" : "disabled"}><i data-lucide="arrow-right"></i></button>
        <button type="button" data-card-action="preview" title="Önizle"><i data-lucide="search"></i></button>
        <button type="button" data-card-action="delete" title="Sil"><i data-lucide="x"></i></button>
      </div>
      ${cardTitle}
      ${getQuestionHeightPercent(question) !== 100 ? `<span class="question-height-badge"><i data-lucide="move-vertical"></i>%${getQuestionHeightPercent(question)}</span>` : ""}
      ${content}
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
  ensureSections();
  renderQuestionGrid();
  showToast(movingIds.length > 1 ? `${movingIds.length} soru taşındı` : "Soru yeni sırasına taşındı");
  return true;
}

let questionMove = null;

function startQuestionMove(event) {
  const card = event.target.closest(".question-card");
  if (!card || event.button !== 0 || !event.isPrimary || event.target.closest("button,input,select,textarea,a,label")) return;
  const ids = state.selectedQuestionIds.has(card.dataset.id) ? selectedQuestions().map((q) => q.id) : [card.dataset.id];
  questionMove = { pointerId: event.pointerId, card, ids, x: event.clientX, y: event.clientY, shiftKey: event.shiftKey, active: false, target: null };
  try { els.questionGrid.setPointerCapture?.(event.pointerId); } catch {}
}

function moveQuestionPointer(event) {
  const move = questionMove;
  if (!move || move.pointerId !== event.pointerId) return;
  if (!move.active && Math.hypot(event.clientX - move.x, event.clientY - move.y) < 6) return;
  move.active = true;
  state.draggedQuestionId = move.card.dataset.id;
  els.questionGrid.querySelectorAll(".question-card").forEach((card) => card.classList.toggle("is-dragging", move.ids.includes(card.dataset.id)));
  event.preventDefault();
  const area = $(".work-area");
  const viewport = area.getBoundingClientRect();
  if (event.clientY < viewport.top + 50) area.scrollTop -= 18;
  if (event.clientY > viewport.bottom - 50) area.scrollTop += 18;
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
    move.after = event.clientY > rect.bottom || (event.clientY >= rect.top && event.clientX > rect.left + rect.width / 2);
    nearest.classList.add(move.after ? "drop-after" : "drop-before");
  }
}

function finishQuestionMove(event) {
  const move = questionMove;
  if (!move || move.pointerId !== event.pointerId) return;
  questionMove = null;
  if (els.questionGrid.hasPointerCapture(event.pointerId)) els.questionGrid.releasePointerCapture(event.pointerId);
  clearQuestionDragState();
  if (event.type === "pointercancel") return;
  if (move.active && move.target) reorderQuestions(move.ids, move.target.dataset.id, move.after);
  else if (!move.active && state.selectionMode) toggleQuestionSelection(move.card.dataset.id, move.shiftKey);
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

function openEditor() {
  openModal(els.editorModal);
  setTimeout(() => els.questionEditor.focus(), 50);
}

function insertEditorHtml(html) {
  openModal(els.editorModal);
  els.questionEditor.focus();
  document.execCommand("insertHTML", false, html);
}

function uploadEditorQuestion() {
  const html = els.questionEditor.innerHTML.trim();
  if (!html) {
    showToast("Önce soru metni yaz");
    return;
  }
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
  els.questionEditor.innerHTML = "";
  closeModal(els.editorModal);
  renderQuestionGrid();
  updateBadges();
  showToast("Editörden soru yüklendi");
}

function setDrawingTool(tool) {
  state.drawingTool = tool;
  els.drawingModal.querySelectorAll("[data-tool]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tool === tool);
  });
  els.moreDrawingModal.classList.add("hidden");
  state.drawingTextArmed = tool === "text" || tool === "math";
  els.drawingHint.textContent = state.drawingTextArmed
    ? "Önce yazılacak metnin konumunu belirleyin."
    : "Şekli yerleştirmek için çizim alanına tıklayın.";
}

function startDrawing(event) {
  const point = drawingPoint(event);
  state.drawingDown = true;
  state.drawingStart = point;
  if (state.drawingTool === "point") {
    drawPoint(point.x, point.y);
    state.drawingDown = false;
  }
  if (state.drawingTool === "text" || state.drawingTool === "math") {
    const text = prompt(state.drawingTool === "math" ? "Matematiksel ifade" : "Metin", state.drawingTool === "math" ? "√x" : "A");
    if (text) drawText(point.x, point.y, text);
    state.drawingDown = false;
  }
}

function moveDrawing() {
  if (!state.drawingDown) return;
}

function finishDrawing(event) {
  if (!state.drawingDown || !state.drawingStart) return;
  const end = drawingPoint(event);
  drawShape(state.drawingStart, end, state.drawingTool);
  state.drawingDown = false;
  state.drawingStart = null;
}

function drawShape(start, end, tool) {
  drawCtx.save();
  drawCtx.strokeStyle = "#111";
  drawCtx.fillStyle = "#111";
  drawCtx.lineWidth = 2;
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const w = Math.abs(start.x - end.x);
  const h = Math.abs(start.y - end.y);

  if (tool === "segment") {
    drawCtx.beginPath();
    drawCtx.moveTo(start.x, start.y);
    drawCtx.lineTo(end.x, end.y);
    drawCtx.stroke();
  }
  if (tool === "rect") drawCtx.strokeRect(x, y, w, h);
  if (tool === "triangle") {
    drawCtx.beginPath();
    drawCtx.moveTo(x + w / 2, y);
    drawCtx.lineTo(x + w, y + h);
    drawCtx.lineTo(x, y + h);
    drawCtx.closePath();
    drawCtx.stroke();
  }
  if (tool === "circle") {
    drawCtx.beginPath();
    drawCtx.arc(start.x, start.y, Math.hypot(end.x - start.x, end.y - start.y), 0, Math.PI * 2);
    drawCtx.stroke();
  }
  if (tool === "ellipse") {
    drawCtx.beginPath();
    drawCtx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    drawCtx.stroke();
  }
  if (tool === "polygon") drawPolygon(x + w / 2, y + h / 2, Math.max(w, h) / 2, 6);
  if (tool === "sector") {
    drawCtx.beginPath();
    drawCtx.moveTo(start.x, start.y);
    drawCtx.arc(start.x, start.y, Math.max(w, h), 0, Math.PI / 2);
    drawCtx.closePath();
    drawCtx.stroke();
  }
  if (tool === "arc") {
    drawCtx.beginPath();
    drawCtx.arc(start.x, start.y, Math.max(w, h), Math.PI * 0.15, Math.PI * 0.85);
    drawCtx.stroke();
  }
  if (tool === "angle") {
    drawCtx.beginPath();
    drawCtx.moveTo(start.x, end.y);
    drawCtx.lineTo(start.x, start.y);
    drawCtx.lineTo(end.x, start.y);
    drawCtx.stroke();
    drawCtx.beginPath();
    drawCtx.arc(start.x, start.y, 24, 0, Math.PI / 2);
    drawCtx.stroke();
  }
  if (tool === "free") {
    drawCtx.beginPath();
    drawCtx.moveTo(start.x, start.y);
    drawCtx.bezierCurveTo(start.x + 70, start.y - 80, end.x - 70, end.y + 80, end.x, end.y);
    drawCtx.stroke();
  }
  drawCtx.restore();
}

function drawPoint(x, y) {
  drawCtx.beginPath();
  drawCtx.arc(x, y, 5, 0, Math.PI * 2);
  drawCtx.fillStyle = "#000";
  drawCtx.fill();
}

function drawText(x, y, text) {
  drawCtx.font = "24px Arial";
  drawCtx.fillStyle = "#000";
  drawCtx.fillText(text, x, y);
}

function drawPolygon(cx, cy, radius, sides) {
  drawCtx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / sides;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) drawCtx.moveTo(x, y);
    else drawCtx.lineTo(x, y);
  }
  drawCtx.closePath();
  drawCtx.stroke();
}

function redrawDrawingCanvas() {
  drawCtx.fillStyle = "#ffffff";
  drawCtx.fillRect(0, 0, els.drawingCanvas.width, els.drawingCanvas.height);
  drawCtx.strokeStyle = "#e2e8f0";
  drawCtx.lineWidth = 1;
  for (let x = 0; x <= els.drawingCanvas.width; x += 28) {
    drawCtx.beginPath();
    drawCtx.moveTo(x, 0);
    drawCtx.lineTo(x, els.drawingCanvas.height);
    drawCtx.stroke();
  }
  for (let y = 0; y <= els.drawingCanvas.height; y += 28) {
    drawCtx.beginPath();
    drawCtx.moveTo(0, y);
    drawCtx.lineTo(els.drawingCanvas.width, y);
    drawCtx.stroke();
  }
  drawCtx.strokeStyle = "#b8c7d8";
  drawCtx.beginPath();
  drawCtx.moveTo(0, els.drawingCanvas.height / 2);
  drawCtx.lineTo(els.drawingCanvas.width, els.drawingCanvas.height / 2);
  drawCtx.moveTo(els.drawingCanvas.width / 2, 0);
  drawCtx.lineTo(els.drawingCanvas.width / 2, els.drawingCanvas.height);
  drawCtx.stroke();
}

function insertDrawingIntoEditor() {
  const src = els.drawingCanvas.toDataURL("image/png");
  document.execCommand("insertHTML", false, `<img src="${src}" style="max-width:100%;display:block;margin:8px 0" />`);
  closeModal(els.drawingModal);
  openModal(els.editorModal);
}

function drawingPoint(event) {
  const rect = els.drawingCanvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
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
  [els.downloadDocBtn, els.sideDownloadBtn, els.sideEmailBtn, els.sidePdfEmailBtn, $("#docGroupSelect")].forEach((button) => { button.disabled = busy; });
}

async function refreshDocumentPreview() {
  const version = (state.documentRenderVersion || 0) + 1;
  state.documentRenderVersion = version;
  state.pdfExportPromise = null;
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
  const brand = layout === "classic" ? "" : `<div class="paper-brand-rule"><span aria-hidden="true"></span><img class="paper-logo" src="${logoSource}" alt="Aren Academy" /></div>`;
  const identity = layout === "form" && firstPage ? `<div class="paper-identity"><span>Adı Soyadı: __________________________</span><span>Sınıfı: ______</span><span>Numarası: ______</span></div>` : "";
  return `<header class="paper-header${school ? " has-school" : ""}">${brand}<h1 class="final-title"><span>${title}</span></h1>${schoolHtml}${identity}</header>`;
}

function buildPaperDividersHtml(layout, columns) {
  if (layout === "minimal" || columns < 2) return "";
  return Array.from({ length: columns - 1 }, (_, index) => {
    const brand = index === Math.floor((columns - 1) / 2) && ["academic", "ribbon"].includes(layout);
    const gutterCenter = (index + 1) * 100 / columns;
    const gutterOffset = ((index + 1) / columns - 0.5) * 18;
    return `<div class="paper-divider${brand ? " branded" : ""}" style="left:calc(${gutterCenter}% + ${gutterOffset}px)" aria-hidden="true">${brand ? '<span class="paper-divider-label">AREN ACADEMY</span>' : ""}</div>`;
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
  const logoSource = pageLayout === "classic" ? "" : await getPaperLogoSource();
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
    layout.firstPageHeight = layout.contentHeight - firstHeaderHeight - metaHeight - 18;
    layout.nextPageHeight = layout.contentHeight - nextHeaderHeight - 18;
    if (layout.firstPageHeight < 70) throw new Error("Başlık ve açıklama çok uzun. Açıklamayı veya kenar boşluklarını kısaltın.");
    const items = await buildPrintableQuestionItems(layout, measureHtml);
    const pages = paginatePrintableItems(items, layout);
    const footerText = state.settings.printOptions.lineTextToggle ? state.settings.printOptions.lineTextValue : "";
    return pages.map((page, index) => `<section class="paper-page" data-page="${index + 1}">${index === 0 ? firstHeader : nextHeader}${index === 0 ? meta : ""}<div class="paper-content columns-${layout.columns}" style="min-height:${index === 0 ? layout.firstPageHeight : layout.nextPageHeight}px">${buildPaperDividersHtml(pageLayout, layout.columns)}${renderPrintablePageSections(page.sections, layout.columns)}</div>${buildWatermarkHtml(layout)}<footer>${footerText ? `<small>${escapeHtml(footerText)}</small>` : ""}<span>${index + 1}</span></footer></section>`).join("");
  } finally { measure.remove(); }
}

async function buildPrintableQuestionItems(layout, measureHtml) {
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
      const gapCss = q.customGap || state.settings.globalGap > 0 ? `${gap}mm` : "12px";
      const printWidth = q.expanded ? "100%" : "82%";
      const numberHtml = q.asDescription ? "" : `<b class="printed-question-number">${escapeHtml(number)}.</b>`;
      const content = q.kind === "manual" ? `<div class="printed-content">${q.html}</div>` : `<img src="${q.src}" alt="${escapeHtml(number)}. soru" />`;
      let html = `<article class="final-question ${q.expanded ? "expanded" : ""} ${q.asDescription ? "description" : ""}" data-question-id="${q.id}" style="--question-gap:${gapCss};--question-print-width:${printWidth}">${numberHtml}${content}</article>`;
      let result = await measureHtml(html, width);
      const heightScale = getQuestionHeightPercent(q) / 100;
      if (heightScale !== 1) {
        const image = result.element.querySelector(":scope > img");
        if (image) {
          image.style.height = `${image.offsetHeight * heightScale}px`;
          image.style.objectFit = "fill";
        } else {
          const contentNode = result.element.querySelector(".printed-content");
          const box = document.createElement("div");
          box.className = "printed-height-box";
          box.style.height = `${contentNode.offsetHeight * heightScale}px`;
          contentNode.before(box);
          box.appendChild(contentNode);
          contentNode.style.transform = `scaleY(${heightScale})`;
          contentNode.style.transformOrigin = "top left";
        }
        html = result.element.outerHTML;
        result = await measureHtml(html, width);
      }
      // Fit only a source that is taller than a complete page.
      if (result.height > layout.nextPageHeight) {
        const available = Math.max(40, layout.nextPageHeight - gap * layout.pxPerMm - 40);
        const img = result.element.querySelector(":scope > img");
        if (img) img.style.cssText = `width:auto;max-width:var(--question-print-width,100%);height:auto;max-height:${available}px;margin-inline:auto;object-fit:contain`;
        else {
          const contentNode = result.element.querySelector(".printed-content");
          const canvas = await html2canvas(contentNode, { scale: 1.5, logging: false, backgroundColor: "#ffffff" });
          if (contentNode.parentElement.classList.contains("printed-height-box")) {
            contentNode.parentElement.style.height = "auto";
            contentNode.style.transform = "none";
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
    if (els.includeOptic.checked) {
      const perPage = 4 * clamp(Math.floor((layout.nextPageHeight - 88) / 23), 1, 30);
      for (let i = 0; i < real.length; i += perPage) {
        const columns = buildAnswerColumns(real.slice(i, i + perPage), (q) => `<div class="optic-row"><span>${escapeHtml(numbers.get(q.id))}</span>${["A", "B", "C", "D", "E"].map((a) => `<em>${a}</em>`).join("")}</div>`);
        const html = `<section class="final-optic"><b>Optik Form${sectionName}</b><div class="optic-identity"><span>Adı Soyadı:</span><span class="optic-name-line"></span></div><div class="answer-columns">${columns}</div></section>`;
        items.push({ html, fullWidth: true, estimatedHeight: (await measureHtml(html, layout.contentWidth)).height });
      }
    }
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

function paginatePrintableItems(items, layout) {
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
    let col = els.smartLayout.checked ? indexOfShortestColumn(page.columnHeights) : flowColumn;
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

function renderPrintablePageSections(sections, columns) {
  return sections.map((s) => s.type === "full" ? s.html : `<section class="final-questions columns-${columns}">${s.columns.map((c) => `<div class="final-column">${c.join("")}</div>`).join("")}</section>`).join("");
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

function saveLocalDraft() {
  const payload = {
    examKind: state.examKind,
    fields: collectFields(),
    settings: state.settings,
    sections: state.sections,
    questions: state.questions,
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch (error) {
    console.warn("Local draft storage unavailable", error);
  }
}

async function importQuestionPackage(event) {
  const file = event.target.files?.[0];
  if (!file) {
    loadLocalDraft();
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

function loadLocalDraft() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    showToast("Kayıtlı taslak yok");
    return;
  }
  applyDraft(JSON.parse(raw));
  showToast("Taslak geri yüklendi");
}

function applyDraft(draft) {
  state.selectedQuestionIds.clear();
  state.selectionAnchorId = null;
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
  };
  state.questions.forEach((question) => { question.loaded = true; });
  normalizeWorkspaceState();
  fillFields(draft.fields || {});
  els.questionGapToggle.checked = state.settings.globalGap > 0 || els.questionGapToggle.checked;
  els.watermarkToggle.checked = Boolean(state.settings.watermark?.enabled);
  applyExamMode();
  updateMarginLabels();
  setAccentColor(state.settings.accentColor || "#0f2f57");
  renderQuestionGrid();
  updateBadges();
}

function collectFields() {
  return {
    testTitle: els.testTitle.value,
    schoolName: els.schoolName.value,
    pageLayout: getPageLayout(),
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

init();
