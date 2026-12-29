const frame = document.querySelector("#app");
const result = document.querySelector("#result");
const output = [];
function check(value, label) {
  output.push((value ? "PASS " : "FAIL ") + label);
  result.textContent = output.join("\n");
  if (!value) throw new Error(label);
}
async function waitForImageEditor(w) {
  const started = Date.now();
  while (!w.eval('state.imageEditor') && Date.now() - started < 3000) await new Promise(resolve => setTimeout(resolve, 25));
}
async function pdfDividerLabelIsVertical(w, paper) {
  const bounds = paper.getBoundingClientRect();
  const label = paper.querySelector(".paper-divider-label").getBoundingClientRect();
  if (label.height <= label.width) return false;
  const { pdfBytes } = await w.createDocumentPdfFile();
  const pdf = await w.pdfjsLib.getDocument({ data: pdfBytes }).promise;
  try {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext("2d");
    await page.render({ canvasContext: context, viewport }).promise;
    const x = Math.floor((label.left - bounds.left) * viewport.width / bounds.width);
    const y = Math.floor((label.top - bounds.top) * viewport.height / bounds.height);
    const width = Math.ceil(label.width * viewport.width / bounds.width);
    const height = Math.ceil(label.height * viewport.height / bounds.height);
    const { data } = context.getImageData(x, y, width, height);
    let inkRows = 0;
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const i = (row * width + col) * 4;
        // Count dark label ink, not the lighter divider line.
        if (data[i] < 105 && data[i + 1] < 130 && data[i + 2] < 160) {
          inkRows++;
          break;
        }
      }
    }
    return inkRows > height / 2;
  } finally {
    await pdf.destroy();
  }
}
document.querySelector("#run").onclick = async () => {
  const w = frame.contentWindow;
  const d = w.document;
  const s = w.eval("state");
  output.length = 0;
  try {
    await w.__workspaceInitPromise;
    await w.clearStoredWorkspaceDraft();
    w.resetImageEditPrefs();
    if (s.questions.length) {
      w.applyDraft({ questions: [], sections: [{ id: "default-section", start: 0, title: "" }], settings: { globalGap: 0, watermark: { enabled: false } }, fields: { testTitle: "", schoolName: "", pageLayout: "classic", autoFitMode: "standard", includeAnswerKey: false, includeOptic: false, groupName: "Grup Yok" } }, { skipAutoSave: true });
    }
    check(typeof w.html2canvas === "function" && !!w.jspdf, "Local PDF dependencies");
    check(d.title==="Aren Sınav Atölyesi" && d.querySelector(".brand strong")?.textContent.trim()==="Aren Sınav Atölyesi" && d.querySelector(".brand-logo")?.getAttribute("src")==="./aren-logo-navy.png", "Aren Academy branding and logo");
    const layoutField=d.querySelector("#paperLayoutField");
    const layoutPopover=d.querySelector("#layoutPreviewPopover");
    layoutField.dispatchEvent(new w.PointerEvent("pointerenter",{pointerType:"mouse"}));
    check(layoutPopover.classList.contains("hidden"),"Layout field hover does not open previews");
    d.querySelector('#layoutPreviewToggle').dispatchEvent(new w.PointerEvent("pointerenter",{pointerType:"mouse"}));
    check(!layoutPopover.classList.contains("hidden") && layoutPopover.querySelectorAll("[data-preview-layout]").length===5,"Eye hover reveals all five layout previews");
    check(layoutPopover.querySelector('[data-preview-layout="classic"]').getAttribute("aria-pressed")==="true","Current layout is highlighted in preview");
    layoutPopover.querySelector('[data-preview-layout="form"]').click();
    check(d.querySelector("#pageLayout").value==="form" && layoutPopover.classList.contains("hidden"),"Preview choice selects and closes layout gallery");
    d.querySelector("#layoutPreviewToggle").click();
    check(!layoutPopover.classList.contains("hidden") && d.querySelector("#layoutPreviewToggle").getAttribute("aria-expanded")==="true","Preview button opens gallery for touch and keyboard");
    d.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Escape",bubbles:true}));
    check(layoutPopover.classList.contains("hidden"),"Escape closes layout gallery");
    d.querySelector("#pageLayout").value="classic";
    check(!d.querySelector(".account-pill") && !d.querySelector(".topbar")?.textContent.includes("Yerel çalışma alanı"), "Unused workspace badge is removed");
    const advancedButton=d.querySelector("#advancedToggleBtn");
    advancedButton.click();
    check(advancedButton.classList.contains("active") && advancedButton.getAttribute("aria-pressed")==="true" && !d.querySelector("#advancedPanel").classList.contains("hidden") && !d.querySelector(".mode-tab.active"),"Advanced settings has its own active state");
    d.querySelector('[data-exam-kind="sheet"]').click();
    check(s.examKind==="sheet" && d.querySelector('[data-exam-kind="sheet"]').classList.contains("active") && d.querySelector("#advancedPanel").classList.contains("hidden") && !d.querySelector("#basicPanel").classList.contains("hidden"),"Exam type exits advanced settings and restores its panel");
    advancedButton.click();
    d.querySelector('[data-exam-kind="trial"]').click();
    check(s.examKind==="trial" && d.querySelector('[data-exam-kind="trial"]').classList.contains("active"),"Trial mode can be selected after advanced settings");
    advancedButton.click();
    d.querySelector('[data-exam-kind="written"]').click();
    check(s.examKind==="written" && d.querySelector('[data-exam-kind="written"]').classList.contains("active"),"Written mode can be selected after advanced settings");
    const eraseCanvas=d.createElement("canvas");
    eraseCanvas.width=eraseCanvas.height=100;
    eraseCanvas.getContext("2d").fillRect(0,0,100,100);
    w.applyCropEdits(eraseCanvas,[{type:"erase",size:.2,points:[{x:.3,y:.5},{x:.7,y:.5}]}]);
    const erasedPixel=eraseCanvas.getContext("2d").getImageData(50,50,1,1).data;
    const keptPixel=eraseCanvas.getContext("2d").getImageData(5,5,1,1).data;
    check(erasedPixel[0]===255 && keptPixel[0]===0,"Eraser removes only the painted part of a crop");
    w.applyCropEdits(eraseCanvas,[
      {type:"pen",size:.04,color:"#ff0000",points:[{x:.3,y:.5},{x:.7,y:.5}]},
      {type:"text",text:"A",x:.1,y:.1,size:.18,color:"#00aa00"},
    ]);
    const drawnPixel=eraseCanvas.getContext("2d").getImageData(50,50,1,1).data;
    const textPixel=eraseCanvas.getContext("2d").getImageData(12,12,20,20).data;
    check(drawnPixel[0]===255 && drawnPixel[1]===0 && textPixel.some((value,index)=>index%4===1 && value>0),"Pen and text are applied after the eraser");
    const layeredCanvas=d.createElement("canvas");
    layeredCanvas.width=layeredCanvas.height=100;
    w.applyCropEdits(layeredCanvas,[
      {type:"text",text:"A",x:.1,y:.1,size:.25,color:"#00aa00"},
      {type:"erase",size:.45,points:[{x:.2,y:.2}]},
    ]);
    const layeredPixels=layeredCanvas.getContext("2d").getImageData(8,8,35,35).data;
    check(layeredPixels.some((value,index)=>index%4===1 && value>100 && layeredPixels[index-1]===0),"Moved text stays above eraser strokes regardless of edit order");
    const blob = await (await fetch("./crop-fixture.png")).blob();
    const sourceCountBefore=s.pdfs.length;
    await w.handleCropSourceFiles([new w.File([blob], "fixture.png", {type:"image/png"})]);
    const imageSourceId=s.currentPdfId;
    check(s.pdfs.length === sourceCountBefore+1 && s.questions.length === 0, "Image opens in crop tool, not as an entire question");
    check((await w.readStoredCropSources()).some(item=>item.id===imageSourceId && item.name==="fixture.png"),"Crop source is saved in browser storage");
    s.pdfs=[];
    s.currentPdfId=null;
    await w.restoreCropSources();
    check(s.pdfs.length===sourceCountBefore+1 && s.pdfs.some(item=>item.id===imageSourceId && item.image),"Crop source opens again from browser storage");
    s.currentPdfId=imageSourceId;
    await w.renderPdfPage();
    check(d.querySelector("#eraseCropModeBtn").hidden && d.querySelector("#penCropModeBtn").hidden && d.querySelector("#textCropModeBtn").hidden && d.querySelector("#cropToolSize").min==="1", "Image tools stay hidden until a crop is edited");
    const canvas = d.querySelector("#pdfCanvas");
    let rect = canvas.getBoundingClientRect();
    const point = w.clientToCanvasPoint({clientX:rect.left+rect.width*.25,clientY:rect.top+rect.height*.3});
    check(Math.abs(point.x/canvas.width-.25)<.001 && Math.abs(point.y/canvas.height-.3)<.001, "Crop coordinate mapping at fitted width");
    s.selection = {startX:canvas.width*.05,startY:canvas.height*.09,endX:canvas.width*.75,endY:canvas.height*.3};
    s.cropEdits=[{type:"erase",size:.04,points:[{x:.1,y:.1},{x:.18,y:.1}]}];
    w.confirmPdfCrop();
    check(s.questions.length===1 && s.questions[0].cropEdits.length===1 && !s.questions[0].loaded && d.querySelectorAll(".question-card").length===0, "Pending crop keeps image edits and waits for Upload");
    const id = s.questions[0].id;
    w.editPdfCrop(id);
    check(!d.querySelector("#eraseCropModeBtn").hidden && !d.querySelector("#penCropModeBtn").hidden && !d.querySelector("#textCropModeBtn").hidden, "Editing a crop reveals image tools");
    w.setCropMode("erase");
    w.setCropToolSize(1);
    check(s.cropToolSizes.erase===1 && d.querySelector("#cropToolSizeValue").value==="1" && d.querySelector(".crop-range").style.getPropertyValue("--crop-progress")==="0%", "Eraser reaches the visible left endpoint");
    w.setCropToolSize(72);
    check(s.cropToolSizes.erase===72 && d.querySelector("#cropToolSize").value==="72" && d.querySelector(".crop-range").style.getPropertyValue("--crop-progress")==="100%", "Eraser reaches the visible right endpoint");
    const sizeSlider=d.querySelector("#cropToolSize");
    sizeSlider.value="1";
    sizeSlider.dispatchEvent(new w.Event("input",{bubbles:true}));
    check(s.cropToolSizes.erase===1 && d.querySelector("#cropToolSizeValue").value==="1", "Native slider and numeric size stay in sync");
    w.setCropMode("pen");
    const editWrap=d.querySelector("#pdfCanvasWrap");
    const editSelection=d.querySelector("#selectionBox");
    const editRect=editSelection.getBoundingClientRect();
    const captureBefore=editWrap.setPointerCapture;
    editWrap.setPointerCapture=()=>{};
    try {
      const drawingEvent={pointerId:405,pointerType:"mouse",button:0,target:editSelection,clientX:editRect.left+30,clientY:editRect.top+30,preventDefault(){}};
      w.startPdfSelection(drawingEvent);
      w.movePdfSelection({...drawingEvent,clientX:editRect.left+60});
      w.finishPdfSelection({...drawingEvent,type:"pointerup"});
      check(s.cropEdits.at(-1)?.type==="pen" && s.cropEdits.at(-1)?.points.length>1,"Pen draws within the selected crop");
    } finally { editWrap.setPointerCapture=captureBefore; }
    w.setCropMode("text");
    s.pendingCropTextPoint={x:.2,y:.2};
    d.querySelector("#cropTextValue").value="Deneme";
    w.addCropText();
    check(s.cropEdits.at(-1)?.type==="text" && s.cropEdits.at(-1)?.text==="Deneme", "Text is added at the selected point");
    const movedText=s.cropEdits.at(-1);
    let visibleTextBox=d.querySelector(".crop-text-box.selected");
    check(!!visibleTextBox && w.getComputedStyle(visibleTextBox).cursor==="move" && visibleTextBox.querySelectorAll("[data-text-resize]").length===8 && visibleTextBox.querySelector("[data-text-resize]").getBoundingClientRect().width<=8,"Text shows a move cursor and compact resize grips");
    const textWrap=d.querySelector("#pdfCanvasWrap");
    const textSelection=d.querySelector("#selectionBox");
    const textRect=textSelection.getBoundingClientRect();
    const textCapture=textWrap.setPointerCapture;
    textWrap.setPointerCapture=()=>{};
    try {
      const drag={pointerId:406,pointerType:"mouse",button:0,target:textSelection,clientX:textRect.left+textRect.width*.2+5,clientY:textRect.top+textRect.height*.2+5,preventDefault(){}};
      w.startPdfSelection(drag);
      w.movePdfSelection({...drag,clientX:drag.clientX+35,clientY:drag.clientY+18});
      w.finishPdfSelection({...drag,type:"pointerup"});
      check(movedText.x>.2 && movedText.y>.2 && d.querySelector("#cropTextModal").classList.contains("hidden"),"Existing text can be dragged without opening a new text dialog");
      visibleTextBox=d.querySelector(".crop-text-box.selected");
      const beforeResize=w.layoutCropText(d.querySelector("#cropEditPreview").getContext("2d"),movedText,d.querySelector("#cropEditPreview").width,d.querySelector("#cropEditPreview").height);
      const grip=visibleTextBox.querySelector('[data-text-resize="se"]');
      const gripRect=grip.getBoundingClientRect();
      const resize={pointerId:407,pointerType:"mouse",button:0,target:grip,clientX:gripRect.left+gripRect.width/2,clientY:gripRect.top+gripRect.height/2,preventDefault(){}};
      w.startPdfSelection(resize);
      w.movePdfSelection({...resize,clientX:resize.clientX+35,clientY:resize.clientY+20});
      w.finishPdfSelection({...resize,type:"pointerup"});
      const afterResize=w.layoutCropText(d.querySelector("#cropEditPreview").getContext("2d"),movedText,d.querySelector("#cropEditPreview").width,d.querySelector("#cropEditPreview").height);
      check(afterResize.width>beforeResize.width && afterResize.height>beforeResize.height && movedText.scaleX>1 && movedText.scaleY>1,"Corner grip scales text and its box together");
      const startX=movedText.x;
      const west=d.querySelector('.crop-text-box.selected [data-text-resize="w"]');
      const westRect=west.getBoundingClientRect();
      const westDrag={pointerId:408,pointerType:"mouse",button:0,target:west,clientX:westRect.left+westRect.width/2,clientY:westRect.top+westRect.height/2,preventDefault(){}};
      w.startPdfSelection(westDrag);
      w.movePdfSelection({...westDrag,clientX:westDrag.clientX-15});
      w.finishPdfSelection({...westDrag,type:"pointerup"});
      check(movedText.x<startX && movedText.scaleX>1,"Left grip expands text and keeps the opposite edge anchored");
      const startY=movedText.y;
      const north=d.querySelector('.crop-text-box.selected [data-text-resize="n"]');
      const northRect=north.getBoundingClientRect();
      const northDrag={pointerId:409,pointerType:"mouse",button:0,target:north,clientX:northRect.left+northRect.width/2,clientY:northRect.top+northRect.height/2,preventDefault(){}};
      w.startPdfSelection(northDrag);
      w.movePdfSelection({...northDrag,clientY:northDrag.clientY-12});
      w.finishPdfSelection({...northDrag,type:"pointerup"});
      check(movedText.y<startY && movedText.scaleY>1,"Top grip expands text and keeps the opposite edge anchored");
    } finally { textWrap.setPointerCapture=textCapture; }
    d.querySelector("#undoCropEditBtn").click();
    check(s.cropEdits.length===2, "Undo removes only the most recent image edit");
    s.pendingCropTextPoint={x:.2,y:.2};
    d.querySelector("#cropTextValue").value="Kalıcı not";
    w.addCropText();
    w.confirmPdfCrop();
    check(s.questions[0].cropEdits.some(edit=>edit.type==="pen") && s.questions[0].cropEdits.some(edit=>edit.type==="text"),"Pen and text are saved with the cropped question");
    w.editPdfCrop(id);
    check(s.cropEdits.some(edit=>edit.type==="pen") && s.cropEdits.some(edit=>edit.type==="text"),"Pen and text return when the crop is reopened");
    w.setCropMode("select");
    const beforeZoomBox=w.canvasToRelativeBox(w.normalizedSelection());
    const beforeZoomScale=s.cropDisplayScale;
    await w.zoomCropBy(1.5);
    const afterZoomBox=w.canvasToRelativeBox(w.normalizedSelection());
    check(s.cropDisplayScale>beforeZoomScale && Math.abs(beforeZoomBox.x-afterZoomBox.x)<.001 && Math.abs(beforeZoomBox.width-afterZoomBox.width)<.001, "Zoom keeps the selected crop aligned");
    check(d.querySelector("#pdfZoomValue").value==="150%", "Zoom percentage stays stable when scrollbars appear");
    await w.zoomCropBy(1 / 3);
    const smallerZoomBox=w.canvasToRelativeBox(w.normalizedSelection());
    check(d.querySelector("#pdfZoomValue").value==="50%" && Math.abs(beforeZoomBox.x-smallerZoomBox.x)<.001 && Math.abs(beforeZoomBox.width-smallerZoomBox.width)<.001,"Crop view can shrink below 100% without moving the selection");
    await w.zoomCropBy(.01);
    check(d.querySelector("#pdfZoomValue").value==="25%" && d.querySelector("#pdfZoomOutBtn").disabled,"Crop zoom stops at 25% and disables zoom out");
    await w.zoomCropBy(4);
    check(d.querySelector("#pdfZoomValue").value==="100%" && s.cropZoom==="fit" && !d.querySelector("#pdfZoomOutBtn").disabled,"Crop zoom returns to fitted width and still allows shrinking");
    await w.zoomCropBy(1.5);
    s.selection.endX=canvas.width*.9;
    s.selectedAnswer="D";
    w.confirmPdfCrop();
    check(d.querySelector("#eraseCropModeBtn").hidden, "Eraser hides after editing is finished");
    check(s.questions.length===1 && s.questions[0].id===id && s.questions[0].answer==="D" && Math.abs(s.questions[0].box.width-.85)<.01, "Editing crop preserves question ID and answer");
    w.markPdfQuestionsLoaded();
    check(d.querySelectorAll(".question-card").length===1, "Upload adds crop once");
    const cropImageBefore=s.questions[0].src;
    check(!!d.querySelector('.question-card [data-card-action="edit-image"]'),"PDF crop has a card image editor button");
    check(d.querySelector('.question-card .card-tools').lastElementChild.dataset.cardAction==='edit-image',"Pen is the last tool in the side toolbar");
    d.querySelector('.question-card [data-card-action="edit-image"]').click();
    await waitForImageEditor(w);
    check(!d.querySelector('#questionImageModal').classList.contains('hidden') && s.imageEditor?.questionId===id,"Card button opens the shared image editor");
    check(s.imageEditor.mode==='text',"Card image editor remembers last tool selected in PDF crop");
    d.querySelector('[data-image-mode="pen"]').click();
    check(w.getComputedStyle(d.querySelector('#questionImageSize')).paddingLeft==='0px' && w.getComputedStyle(d.querySelector('#questionImageSize')).paddingRight==='0px',"Image editor slider has no inset at either endpoint");
    const imageEditorCanvas=d.querySelector('#questionImageCanvas');
    const imageEditorCapture=imageEditorCanvas.setPointerCapture;
    imageEditorCanvas.setPointerCapture=()=>{};
    try {
      const editorRect=imageEditorCanvas.getBoundingClientRect();
      const penStart={pointerId:501,button:0,clientX:editorRect.left+editorRect.width*.4,clientY:editorRect.top+editorRect.height*.4};
      w.startQuestionImageGesture(penStart);
      w.moveQuestionImageGesture({...penStart,clientX:penStart.clientX+20});
      w.finishQuestionImageGesture({...penStart,type:'pointerup'});
      check(s.imageEditor.edits.at(-1)?.type==='pen' && s.imageEditor.edits.at(-1).points.length>1,"Card pen draws on the question image");
    } finally { imageEditorCanvas.setPointerCapture=imageEditorCapture; }
    d.querySelector('#cancelQuestionImageBtn').click();
    check(s.questions[0].src===cropImageBefore,"Cancel discards card image edits");
    d.querySelector('.question-card [data-card-action="edit-image"]').click();
    await waitForImageEditor(w);
    d.querySelector('[data-image-mode="erase"]').click();
    const eraseRect=imageEditorCanvas.getBoundingClientRect();
    const eraseCapture=imageEditorCanvas.setPointerCapture;
    imageEditorCanvas.setPointerCapture=()=>{};
    try {
      const eraseAt={pointerId:503,button:0,clientX:eraseRect.left+eraseRect.width*.6,clientY:eraseRect.top+eraseRect.height*.6};
      w.startQuestionImageGesture(eraseAt);
      w.finishQuestionImageGesture({...eraseAt,type:'pointerup'});
      check(s.imageEditor.edits.at(-1)?.type==='erase',"Card eraser edits the selected question image");
    } finally { imageEditorCanvas.setPointerCapture=eraseCapture; }
    d.querySelector('[data-image-mode="text"]').click();
    const imageTextRect=imageEditorCanvas.getBoundingClientRect();
    w.startQuestionImageGesture({pointerId:502,button:0,clientX:imageTextRect.left+imageTextRect.width*.2,clientY:imageTextRect.top+imageTextRect.height*.2});
    d.querySelector('#questionImageText').value='Kart notu';
    d.querySelector('#addQuestionImageTextBtn').click();
    check(s.imageEditor.edits.at(-1)?.type==='text',"Card editor adds text");
    const cardText=s.imageEditor.edits.at(-1);
    const cardTextBounds=w.layoutCropText(imageEditorCanvas.getContext('2d'),cardText,imageEditorCanvas.width,imageEditorCanvas.height);
    const cardTextStart={x:cardText.x,y:cardText.y};
    const cardTextCapture=imageEditorCanvas.setPointerCapture;
    imageEditorCanvas.setPointerCapture=()=>{};
    try {
      const moveAt={pointerId:504,button:0,clientX:imageTextRect.left+(cardTextBounds.x+cardTextBounds.width/2)*imageTextRect.width/imageEditorCanvas.width,clientY:imageTextRect.top+(cardTextBounds.y+cardTextBounds.height/2)*imageTextRect.height/imageEditorCanvas.height};
      w.startQuestionImageGesture(moveAt);
      w.moveQuestionImageGesture({...moveAt,clientX:moveAt.clientX+20,clientY:moveAt.clientY+10});
      w.finishQuestionImageGesture({...moveAt,type:'pointerup'});
      check(cardText.x>cardTextStart.x && cardText.y>cardTextStart.y,"Card text can be moved after insertion");
      const movedBounds=w.layoutCropText(imageEditorCanvas.getContext('2d'),cardText,imageEditorCanvas.width,imageEditorCanvas.height);
      const resizeAt={pointerId:505,button:0,clientX:imageTextRect.left+(movedBounds.x+movedBounds.width)*imageTextRect.width/imageEditorCanvas.width,clientY:imageTextRect.top+(movedBounds.y+movedBounds.height)*imageTextRect.height/imageEditorCanvas.height};
      w.startQuestionImageGesture(resizeAt);
      w.moveQuestionImageGesture({...resizeAt,clientX:resizeAt.clientX+20,clientY:resizeAt.clientY+15});
      w.finishQuestionImageGesture({...resizeAt,type:'pointerup'});
      check(cardText.scaleX>1 && cardText.scaleY>1,"Card text scales from its corner handle");
    } finally { imageEditorCanvas.setPointerCapture=cardTextCapture; }
    d.querySelector('#saveQuestionImageBtn').click();
    check(s.questions[0].imageEdits?.length===2 && s.questions[0].src!==cropImageBefore,"Card edit is saved to PDF-sourced question");
    w.editPdfCrop(id);
    w.confirmPdfCrop();
    check(s.questions[0].imageEdits?.length===2 && !!s.questions[0].imageBaseSrc,"Re-editing source crop preserves card edits");
    await w.addImageFiles([new w.File([blob],"photo.png",{type:"image/png"})]);
    const photo=s.questions.at(-1);
    check(!!d.querySelector(`.question-card[data-id="${photo.id}"] [data-card-action="edit-image"]`),"Uploaded photo has the same card image editor");
    d.querySelector(`.question-card[data-id="${photo.id}"] [data-card-action="edit-image"]`).click();
    await waitForImageEditor(w);
    check(s.imageEditor?.questionId===photo.id,"Photo opens in card image editor");
    d.querySelector('#cancelQuestionImageBtn').click();

    // Persistent image/crop edit tool, size and color preferences across openings and sync
    d.querySelector(`.question-card[data-id="${photo.id}"] [data-card-action="edit-image"]`).click();
    await waitForImageEditor(w);
    d.querySelector('[data-image-mode="erase"]').click();
    const imgSizeInput=d.querySelector('#questionImageSize');
    imgSizeInput.value="34";
    imgSizeInput.dispatchEvent(new w.Event("input",{bubbles:true}));
    d.querySelector('[data-image-mode="pen"]').click();
    imgSizeInput.value="9";
    imgSizeInput.dispatchEvent(new w.Event("input",{bubbles:true}));
    d.querySelector('[data-image-mode="erase"]').click();
    check(imgSizeInput.value==="34" && d.querySelector('#questionImageSizeValue').textContent==="34","Switching image editor tools keeps each tool's size");
    d.querySelector('#cancelQuestionImageBtn').click();

    d.querySelector(`.question-card[data-id="${photo.id}"] [data-card-action="edit-image"]`).click();
    await waitForImageEditor(w);
    check(s.imageEditor.mode==="erase" && imgSizeInput.value==="34" && s.imageEditor.sizes.pen===9,"Image editor remembers last tool and sizes after reopening");
    d.querySelector('#cancelQuestionImageBtn').click();

    w.editPdfCrop(id);
    check(s.cropMode==="erase" && d.querySelector("#cropToolSizeValue").value==="34","PDF crop editor inherits last tool and size from image editor");
    w.setCropMode("pen");
    w.setCropToolSize(11);
    d.querySelector("#cropToolColor").value="#dc2626";
    d.querySelector("#cropToolColor").dispatchEvent(new w.Event("input",{bubbles:true}));
    w.confirmPdfCrop();
    const grid=d.querySelector('#questionGrid');
    const originalGridCapture=grid.setPointerCapture;
    grid.setPointerCapture=()=>{};
    try {
      const sourceCard=d.querySelector(`.question-card[data-id="${id}"]`);
      const targetCard=d.querySelector(`.question-card[data-id="${photo.id}"]`);
      const startRect=sourceCard.getBoundingClientRect();
      const targetRect=targetCard.getBoundingClientRect();
      const dragEvent={pointerId:701,button:0,isPrimary:true,target:sourceCard.querySelector('img'),clientX:startRect.left+50,clientY:startRect.top+60,preventDefault(){}};
      w.startQuestionMove(dragEvent);
      w.moveQuestionPointer({...dragEvent,clientX:targetRect.right-20,clientY:targetRect.top+80});
      check(sourceCard.classList.contains('is-dragging') && targetCard.classList.contains('drop-after'),"Dragging a question image shows its insertion position");
      w.finishQuestionMove({...dragEvent,type:'pointerup'});
      check(s.questions.at(-1).id===id,"Pointer drag reorders the questions");
      w.reorderQuestion(id,photo.id,false);
    } finally { grid.setPointerCapture=originalGridCapture; }
    s.questions.pop();
    w.renderQuestionGrid();
    d.querySelector('.answer-row [data-answer="D"]').click();
    check(s.questions[0].answer==="", "Selected answer can be cleared");
    check(w.getQuestionNumberMap([{id:"one"},{id:"pending",loaded:false},{id:"two"}],false).get("two")==="2", "Pending crops do not create gaps in printed numbering");
    const originalWidth=d.querySelector(".question-card").offsetWidth;
    d.querySelector('[data-card-action="expand"]').click();
    check(d.querySelector(".question-card").offsetWidth===originalWidth && s.questions[0].expanded, "Expand changes paper only");
    s.cropZoom="2";
    await w.renderPdfPage();
    rect=canvas.getBoundingClientRect();
    const zoomPoint=w.clientToCanvasPoint({clientX:rect.left+rect.width*.6,clientY:rect.top+rect.height*.4});
    check(Math.abs(zoomPoint.x/canvas.width-.6)<.001,"Crop coordinate mapping after zoom");
    const wrap=d.querySelector("#pdfCanvasWrap");
    const originalCapture=wrap.setPointerCapture;
    wrap.setPointerCapture=()=>{};
    try {
      const touch=(id,x,y)=>({pointerId:id,pointerType:"touch",button:0,target:canvas,clientX:x,clientY:y,preventDefault(){}});
      const beforePinchScale=s.cropDisplayScale;
      const centerX=rect.left+rect.width*.5;
      const centerY=rect.top+rect.height*.3;
      w.startPdfSelection(touch(101,centerX-35,centerY));
      w.startPdfSelection(touch(102,centerX+35,centerY));
      w.movePdfSelection(touch(102,centerX+75,centerY));
      check(s.cropDisplayScale>beforePinchScale && !s.isSelecting,"Two-finger pinch zooms without drawing a crop");
      const viewer=d.querySelector("#pdfViewer");
      const beforePan={left:viewer.scrollLeft,top:viewer.scrollTop};
      w.movePdfSelection(touch(101,centerX-60,centerY-25));
      w.movePdfSelection(touch(102,centerX+50,centerY-25));
      check(viewer.scrollLeft>beforePan.left+8 || viewer.scrollTop>beforePan.top+8,"Two fingers can pan the zoomed document");
      w.finishPdfSelection(touch(101,centerX-60,centerY-25));
      check(!s.pinchGesture && s.panGesture?.pointerId===102,"One remaining finger continues panning after a pinch");
      const beforeSinglePan=viewer.scrollTop;
      w.movePdfSelection(touch(102,centerX+50,centerY-55));
      check(viewer.scrollTop>beforeSinglePan+8,"Remaining finger drags the zoomed page");
      w.finishPdfSelection(touch(102,centerX+50,centerY-55));
      await w.renderPdfPage({preserveSelection:true});
      check(s.cropTouches.size===0 && !s.pinchGesture && !s.panGesture,"Pinch gesture releases both touches");
    } finally { wrap.setPointerCapture=originalCapture; }
    const fixtureDocument=new w.jspdf.jsPDF();
    fixtureDocument.text("Fixture question",20,20);
    const pdfBlob=fixtureDocument.output("blob");
    await w.loadCropSources([new w.File([pdfBlob],"fixture.pdf",{type:"application/pdf"})]);
    const pdfSourceId=s.currentPdfId;
    check(s.pdfs.some(item=>item.id===pdfSourceId && item.name==="fixture.pdf") && canvas.width>0,"PDF source loads alongside image");
    await Promise.all([w.renderPdfPage(),w.renderPdfPage(),w.renderPdfPage()]);
    check(!s.cropRendering,"Concurrent page renders finish cleanly");
    const originalConfirm=w.confirm;
    try {
      w.confirm=()=>false;
      await w.deleteCurrentCropSource();
      check(s.pdfs.some(item=>item.id===pdfSourceId),"Cancelled deletion keeps the crop source");
      w.confirm=()=>true;
      await w.deleteCurrentCropSource();
      check(!s.pdfs.some(item=>item.id===pdfSourceId) && !(await w.readStoredCropSources()).some(item=>item.id===pdfSourceId),"Deleting a PDF removes only its saved source");
      s.currentPdfId=imageSourceId;
      await w.deleteCurrentCropSource();
      check(!(await w.readStoredCropSources()).some(item=>item.id===imageSourceId) && s.questions.length===1,"Deleting a source preserves its cropped questions");
    } finally { w.confirm=originalConfirm; }
    await w.loadCropSources([
      new w.File([blob],"bulk-fixture.png",{type:"image/png"}),
      new w.File([pdfBlob],"bulk-fixture.pdf",{type:"application/pdf"}),
    ]);
    const bulkSourceIds=s.pdfs.map(item=>item.id);
    const questionsBeforeBulkDelete=JSON.stringify(s.questions);
    const originalFrameWidth=frame.style.width;
    const editButtons=[...d.querySelectorAll('[data-crop-mode="erase"], [data-crop-mode="pen"], [data-crop-mode="text"]')];
    const originalToolVisibility=editButtons.map(button=>button.hidden);
    try {
      editButtons.forEach(button=>{button.hidden=false;});
      for (const width of [1280,768,390,320]) {
        frame.style.width=width+"px";
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const toolbar=d.querySelector('.pdf-topbar').getBoundingClientRect();
        const controls=[...d.querySelectorAll('.pdf-topbar > *')].map(control=>control.getBoundingClientRect());
        const contained=controls.every(rect=>rect.left>=toolbar.left-1 && rect.right<=toolbar.right+1);
        const separate=controls.every((rect,index)=>controls.slice(index+1).every(other=>rect.right<=other.left+1 || other.right<=rect.left+1 || rect.bottom<=other.top+1 || other.bottom<=rect.top+1));
        check(contained && separate,"Crop toolbar fits without overlapping at "+width+" px");
      }
    } finally {
      frame.style.width=originalFrameWidth;
      editButtons.forEach((button,index)=>{button.hidden=originalToolVisibility[index];});
    }
    const originalTransaction=w.cropSourceTransaction;
    try {
      w.confirm=()=>false;
      d.querySelector('#deleteAllPdfsBtn').click();
      check(s.pdfs.length===bulkSourceIds.length && (await w.readStoredCropSources()).length===bulkSourceIds.length,"Cancelling bulk deletion keeps every source");
      w.confirm=()=>true;
      w.cropSourceTransaction=async()=>{throw new Error("Simulated storage failure");};
      await w.deleteAllCropSources();
      check(s.pdfs.length===bulkSourceIds.length && !d.querySelector('#deleteAllPdfsBtn').disabled,"Failed bulk deletion preserves the list and allows retry");
      w.cropSourceTransaction=originalTransaction;
      await w.deleteAllCropSources();
      check(s.pdfs.length===0 && !s.currentPdfId && (await w.readStoredCropSources()).length===0,"Bulk deletion removes PDF and image sources from memory and storage");
      check(JSON.stringify(s.questions)===questionsBeforeBulkDelete,"Bulk deletion preserves every cropped question and its edits");
      await w.restoreCropSources();
      check(s.pdfs.length===0 && d.querySelector('#deleteAllPdfsBtn').disabled && !d.querySelector('#cropStartModal').classList.contains('hidden'),"Deleted sources stay deleted after restore and the empty picker opens");
      w.cropSourceTransaction=async()=>{throw new Error("Storage unavailable");};
      await w.loadCropSources([new w.File([blob],"temporary.png",{type:"image/png"})]);
      check(s.pdfs.length===1 && !s.pdfs[0].persisted,"Unsaved sources remain usable when browser storage is unavailable");
      await w.deleteAllCropSources();
      check(s.pdfs.length===0,"Bulk deletion also removes temporary sources without browser storage");
    } finally { w.confirm=originalConfirm; w.cropSourceTransaction=originalTransaction; }
    w.closePdfModal();
    w.closeModal(d.querySelector("#cropStartModal"));
    const source=s.questions[0].src;
    w.applyDraft({questions:["r1","r2","r3","r4"].map(id=>({id,kind:"image",src:source,loaded:true})),sections:[{id:"rs1",start:0,title:"Bir"},{id:"rs2",start:2,title:"Iki"}]});
    check(w.reorderQuestion("r4","r1",false) && s.questions.map(q=>q.id).join(",")==="r4,r1,r2,r3" && s.sections[1].start===3,"Question reorder updates order and section boundary");
    const questions=Array.from({length:16},(_,i)=>({id:"check-"+i,kind:"image",src:source,loaded:true,answer:i%2?"B":"",expanded:i===2,asDescription:i===0,customGap:i===3,bottomGap:i===3?5:0}));
    questions[5]={...questions[5],kind:"manual",html:'<p><b>Tabloyu inceleyiniz:</b></p><table><tr><td>12</td><td>24</td></tr></table><p>Toplam nedir?</p>'};
    w.applyDraft({questions,sections:[{id:"s1",start:0,title:"Turkce"},{id:"s2",start:8,title:"Matematik",resetNumbering:true,newPage:true}],settings:{globalGap:35,watermark:{enabled:true,type:"text",text:"KEY TEST",opacity:20,size:80,angle:45,color:"#174a7c"}},fields:{testTitle:"Turkce denemesi",includeAnswerKey:true,includeOptic:true,groupName:"2"}});
    check(w.getQuestionGap(s.questions[3])===5 && w.getQuestionGap(s.questions[4])===35,"Per-question spacing overrides global gap");
    await w.openDocumentPreview();
    let pages=[...d.querySelectorAll(".paper-page")];
    check(pages.length>1,"Questions paginate across multiple A4 sheets");
    check(Math.abs(pages[0].offsetWidth/pages[0].offsetHeight-210/297)<.002,"True A4 proportions");
    check(d.querySelectorAll(".final-question").length===16,"All questions and descriptions appear exactly once");
    const customGap=parseFloat(w.getComputedStyle(d.querySelector('[data-question-id="check-3"]')).marginBottom);
    const globalGap=parseFloat(w.getComputedStyle(d.querySelector('[data-question-id="check-4"]')).marginBottom);
    check(Math.abs(customGap-5*96/25.4)<.1 && Math.abs(globalGap-35*96/25.4)<.1,"Printed spacing is exactly 5 mm and 35 mm");
    check(!d.querySelector('[data-question-id="check-0"] .printed-question-number'),"Description has no question number");
    check(d.querySelector('[data-question-id="check-2"]').offsetWidth>d.querySelector('[data-question-id="check-1"]').offsetWidth*1.8,"Expanded question spans both columns");
    const normalQuestion=d.querySelector('[data-question-id="check-1"]');
    const normalImage=normalQuestion.querySelector(":scope > img");
    const expandedQuestion=d.querySelector('[data-question-id="check-2"]');
    const expandedImage=expandedQuestion.querySelector(":scope > img");
    check(Math.abs(normalImage.offsetWidth/normalQuestion.clientWidth-.82)<.03 && expandedImage.offsetWidth/expandedQuestion.clientWidth>.97,"Normal crops print compact while expanded crops stay full width");
    check(d.querySelectorAll(".paper-watermark").length===pages.length,"Watermark present on every page");
    check([...d.querySelectorAll(".paper-content")].every(content=>content.getBoundingClientRect().bottom<content.closest(".paper-page").querySelector("footer").getBoundingClientRect().top),"No content overlaps page footer");
    const floatingDock=d.querySelector("#floatingDock");
    const preparePaperBtn=d.querySelector("#preparePaperBtn");
    if (floatingDock && preparePaperBtn && !floatingDock.classList.contains("hidden")) {
      const dockRect=floatingDock.getBoundingClientRect();
      const btnRect=preparePaperBtn.getBoundingClientRect();
      const dockClearsBtn=dockRect.right<=btnRect.left || dockRect.left>=btnRect.right || dockRect.bottom<=btnRect.top || dockRect.top>=btnRect.bottom;
      check(dockClearsBtn,"Floating dock does not overlap preview/PDF button");
    }
    const memberEdition=w.location.pathname.startsWith("/app/");
    d.querySelector("#schoolName").value="Aren Academy";
    for (const layout of ["classic","academic","ribbon","form","minimal"]) {
      d.querySelector("#pageLayout").value=layout;
      await w.refreshDocumentPreview();
      const layoutPages=[...d.querySelectorAll(".paper-page")];
      check(d.querySelector(".final-paper").classList.contains(`layout-${layout}`) && layoutPages.length>1,`${layout} page layout renders across pages`);
      check(layoutPages.every(page=>page.querySelector(".paper-school")?.textContent==="Aren Academy"),`${layout} repeats institution on each page`);
      check(!layoutPages[0].querySelector(".final-meta")?.textContent.includes("Aren Academy"),`${layout} keeps institution separate from description`);
      if (memberEdition) {
        check(layout==="classic" ? !d.querySelector(".paper-logo") : layoutPages.every(page=>page.querySelector(".paper-logo")?.getAttribute("src")?.startsWith("data:image/png;base64,") && page.querySelector(".paper-logo").alt==="Aren Academy"),`${layout} uses its intended branding`);
      } else {
        check(!d.querySelector(".paper-logo") && !d.querySelector(".paper-brand-rule") && !d.querySelector(".paper-divider-label"),`${layout} omits Aren Academy branding on public edition`);
      }
      check(layoutPages.every(page=>page.querySelectorAll(".paper-divider").length===(layout==="minimal"?0:1)),`${layout} uses its intended column dividers`);
      if (layout!=="minimal") check(layoutPages.every(page=>{
        const content=page.querySelector(".paper-content");
        const divider=content.querySelector(".paper-divider");
        const center=content.getBoundingClientRect().left+content.getBoundingClientRect().width/2;
        return Math.abs(divider.getBoundingClientRect().left-center)<2 && divider.offsetHeight>=content.clientHeight-1;
      }),`${layout} center divider stays in the column gutter`);
      if (memberEdition && layout!=="classic") check(layoutPages.every(page=>{
        const logo=page.querySelector(".paper-logo").getBoundingClientRect();
        const header=page.querySelector(".paper-header").getBoundingClientRect();
        return page.querySelector(".paper-brand-rule") && Math.abs(logo.right-header.right)<2 && logo.top<header.top+40;
      }),`${layout} places the logo at the right end of a rule`);
      if (memberEdition && ["academic","ribbon"].includes(layout)) check(layoutPages.every(page=>{
        const label=page.querySelector(".paper-divider-label");
        if (!label || label.hidden || label.textContent!=="AREN ACADEMY") return false;
        const rect=label.getBoundingClientRect();
        return [...page.querySelectorAll(".paper-content > .final-question.expanded")].every(q=>{
          const question=q.getBoundingClientRect();
          return rect.bottom<=question.top || rect.top>=question.bottom;
        });
      }),`${layout} keeps vertical branding clear of full-width questions`);
      if (memberEdition && ["academic","ribbon"].includes(layout)) check(await pdfDividerLabelIsVertical(w,layoutPages[0]),`${layout} PDF keeps AREN ACADEMY vertical`);
      if (layout==="ribbon") check(w.getComputedStyle(layoutPages[0].querySelector(".paper-header")).backgroundColor==="rgb(255, 255, 255)","Ribbon header no longer uses a full ink-heavy fill");
      check(w.collectFields().pageLayout===layout,`${layout} choice is included in saved fields`);
      check([...d.querySelectorAll(".paper-content")].every(content=>content.getBoundingClientRect().bottom<content.closest(".paper-page").querySelector("footer").getBoundingClientRect().top),`${layout} content clears footer`);
    }
    const columnSelect=d.querySelector("#columnCount");
    const originalColumns=columnSelect.value;
    d.querySelector("#pageLayout").value="classic";
    columnSelect.value="3";
    await w.refreshDocumentPreview();
    check([...d.querySelectorAll(".paper-page")].every(page=>page.querySelectorAll(".paper-divider").length===2),"Three-column pages place a divider in each gutter");
    columnSelect.value="1";
    await w.refreshDocumentPreview();
    check(!d.querySelector(".paper-divider"),"Single-column pages omit a divider that would cross questions");
    columnSelect.value=originalColumns;
    d.querySelector("#pageLayout").value="classic";
    await w.refreshDocumentPreview();
    const wideQuestion=d.querySelector(".paper-content > .final-question.expanded");
    check(Boolean(wideQuestion) && w.getComputedStyle(wideQuestion).backgroundColor==="rgb(255, 255, 255)" && Number(w.getComputedStyle(wideQuestion).zIndex)>Number(w.getComputedStyle(wideQuestion.parentElement.querySelector(".paper-divider")).zIndex),"Full-width question covers the divider instead of sharing its ink");
    const before=[...d.querySelectorAll(".final-question")].map(q=>q.dataset.questionId).join();
    d.querySelector("#docGroupSelect").value="B";
    d.querySelector("#docGroupSelect").dispatchEvent(new w.Event("change"));
    await new Promise(resolve=>setTimeout(resolve,700));
    const after=[...d.querySelectorAll(".final-question")].map(q=>q.dataset.questionId).join();
    check(before!==after && s.questions[0].id==="check-0","Booklet B changes order without modifying workspace");
    const file=await w.createDocumentPdfFile();
    check(file.filename.endsWith("-B.pdf") && new TextDecoder().decode(file.pdfBytes.slice(0,5))==="%PDF-","PDF export creates a real named PDF");
    const originalPicker=w.showSaveFilePicker;
    const originalCreate=w.createDocumentPdfFile;
    const calls=[];
    let savedBytes=0;
    w.showSaveFilePicker=async()=>{calls.push("picker");return {createWritable:async()=>({write:async blob=>{savedBytes=blob.size;},close:async()=>{}})};};
    w.createDocumentPdfFile=async()=>{calls.push("pdf");return originalCreate();};
    await w.downloadDocumentPdf();
    check(calls.join(",")==="picker,pdf" && savedBytes===file.pdfBytes.length,"Save As opens before rendering and writes the complete PDF");
    calls.length=0;
    w.showSaveFilePicker=async()=>{throw new w.DOMException("Cancelled","AbortError");};
    await w.downloadDocumentPdf();
    check(calls.length===0,"Cancelling Save As does not create or download a file");
    const originalDownload=w.downloadFile;
    const downloads=[];
    w.downloadFile=(filename,type,bytes)=>downloads.push({filename,type,size:bytes.length});
    w.showSaveFilePicker=async()=>({createWritable:async()=>{throw new w.DOMException("Permission denied","NotAllowedError");}});
    await w.downloadDocumentPdf();
    check(downloads.length===1 && downloads[0].size===file.pdfBytes.length && downloads[0].type==="application/pdf","Failed folder write falls back to downloading the complete PDF");
    w.showSaveFilePicker=async()=>({createWritable:async()=>({write:async()=>{throw new Error("Disk full");},abort:async()=>calls.push("abort")})});
    await w.downloadDocumentPdf();
    check(downloads.length===2 && calls.includes("abort"),"Failed PDF write aborts the file stream and uses browser download");
    w.showSaveFilePicker=undefined;
    await w.downloadDocumentPdf();
    check(downloads.length===3 && downloads.every(item=>item.filename.endsWith(".pdf")),"Browsers without Save As download a valid PDF");
    w.downloadFile=originalDownload;
    w.showSaveFilePicker=originalPicker;
    w.createDocumentPdfFile=originalCreate;
    const pdf=await w.pdfjsLib.getDocument({data:file.pdfBytes.slice()}).promise;
    pages=[...d.querySelectorAll(".paper-page")];
    check(pdf.numPages===pages.length,"PDF and preview have identical page counts");
    const page=await pdf.getPage(1);
    const viewport=page.getViewport({scale:1});
    check(Math.abs(viewport.width/viewport.height-210/297)<.002,"Exported PDF uses actual A4 dimensions");
    const rendered=document.createElement("canvas");
    rendered.width=viewport.width;rendered.height=viewport.height;
    await page.render({canvasContext:rendered.getContext("2d"),viewport}).promise;
    document.querySelector("#pdfImage").src=rendered.toDataURL();
    const pixels=rendered.getContext("2d").getImageData(0,0,rendered.width,rendered.height).data;
    let ink=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]<230||pixels[i+1]<230||pixels[i+2]<230)ink++;
    check(ink>10000,"Exported PDF contains visible page content");
    w.closeModal(d.querySelector("#documentModal"));
    w.openSplitModal("check-2",2);
    check(!d.querySelector("#splitModal").classList.contains("hidden"),"Section split opens on a valid question");
    w.closeModal(d.querySelector("#splitModal"));
    check(s.questions[8] && w.getQuestionNumberMap().get(s.questions[8].id)==="1","Section numbering restarts at one");
    w.openWatermarkModal();
    d.querySelector('input[name="watermarkType"][value="image"]').checked=true;
    d.querySelector("#watermarkImagePreview").src=source;
    w.saveWatermark();
    check(s.settings.watermark.type==="image" && s.settings.watermark.image===source,"Image watermark is saved");
    s.settings.printOptions.preserveTitleCase=true;
    s.settings.printOptions.centerMeta=true;
    s.settings.printOptions.lineTextToggle=true;
    s.settings.printOptions.lineTextValue="Key Test";
    d.querySelector("#groupName").value="Grup Yok";
    d.querySelector("#paperSize").value="a5";
    d.querySelector("#orientation").value="landscape";
    await w.openDocumentPreview();
    pages=[...d.querySelectorAll(".paper-page")];
    check(Math.abs(pages[0].offsetWidth/pages[0].offsetHeight-210/148)<.005,"A5 landscape uses correct dimensions");
    check(d.querySelector(".final-title").textContent==="Turkce denemesi" && d.querySelector(".final-meta.centered") && d.querySelector("footer small").textContent==="Key Test","Other page settings affect output");
    check(d.querySelector(".paper-watermark img"),"Image watermark appears on paper");
    w.applyDraft({questions:Array.from({length:61},(_,i)=>({id:"answers-"+i,kind:"manual",html:"<p>Örnek soru</p>",loaded:true,answer:["A","B","C","D","E"][i%5]})),sections:[{id:"answers-section",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{paperSize:"a4",orientation:"portrait",pageLayout:"classic",includeAnswerKey:true,includeOptic:true,groupName:"Grup Yok"}});
    await w.openDocumentPreview();
    const keys=[...d.querySelectorAll(".final-answer-key")];
    const optics=[...d.querySelectorAll(".final-optic")];
    check(keys.length===1 && optics.length===1,"61 answers stay together in one key and one optical form");
    for (const [blocks,rowSelector,label] of [[keys,".answer-key-row","Answer key"],[optics,".optic-row","Optical form"]]) {
      check(blocks.every(block=>block.querySelectorAll(".answer-column").length===4),`${label} has four vertical columns`);
      check(blocks.flatMap(block=>[...block.querySelectorAll(`${rowSelector} > span`)].map(el=>Number(el.textContent.replace(".","")))).join(",")===Array.from({length:61},(_,i)=>i+1).join(","),`${label} lists every number in column order once`);
      check(blocks.every(block=>[...block.querySelectorAll(".answer-column")].every(col=>{
        const rows=[...col.querySelectorAll(rowSelector)];
        return rows.every((row,i)=>!i || row.offsetTop>rows[i-1].offsetTop);
      })),`${label} rows run from top to bottom`);
    }
    check(optics.every(block=>block.querySelector(".optic-identity")?.textContent.includes("Adı Soyadı:") && block.querySelector(".optic-name-line").offsetWidth>100),"Each optical form has a name writing line");
    check([...d.querySelectorAll(".optic-row")].every(row=>row.querySelectorAll("em").length===5),"Optical choices have five empty bubbles per question");
    check([...d.querySelectorAll(".paper-content")].every(content=>content.getBoundingClientRect().bottom<content.closest(".paper-page").querySelector("footer").getBoundingClientRect().top),"Four-column forms clear every page footer");
    w.closeModal(d.querySelector("#documentModal"));
    w.applyDraft({questions:Array.from({length:6},(_,i)=>({id:"batch-"+i,kind:"image",src:source,loaded:true,answer:["A","B","C"][i%3]})),sections:[{id:"batch-section-1",start:0,title:"Bir"},{id:"batch-section-2",start:3,title:"İki"}],settings:{globalGap:0},fields:{includeAnswerKey:false,includeOptic:false,columnCount:"2",paperSize:"a4",orientation:"portrait"}});
    d.querySelector("#selectionModeBtn").click();
    const selectQuestion=id=>d.querySelector(`[data-id="${id}"] [data-select-question]`).click();
    selectQuestion("batch-1");selectQuestion("batch-3");
    check(s.selectedQuestionIds.size===2 && d.querySelectorAll(".question-card.is-selected").length===2,"Multiple questions can be selected without changing answers");
    d.querySelector("#expandSelectedBtn").click();
    check(s.questions.filter(q=>q.expanded).map(q=>q.id).join(",")==="batch-1,batch-3" && s.questions[1].answer==="B","Bulk expand changes only the selected questions");
    d.querySelector("#collapseSelectedBtn").click();
    check(s.questions.every(q=>!q.expanded),"Bulk collapse restores selected questions to normal width");
    d.querySelector("#heightSelectedBtn").click();
    d.querySelector("#questionHeightValue").value="65";
    d.querySelector("#questionHeightValue").dispatchEvent(new w.Event("input",{bubbles:true}));
    d.querySelector("#applyQuestionHeightBtn").click();
    check(s.questions.filter(q=>q.printHeightPercent===65).length===2 && d.querySelectorAll(".question-height-badge").length===2,"Bulk height applies only to selected questions");
    d.querySelector("#moveSelectedBtn").click();
    d.querySelector("#moveQuestionsTarget").value="batch-5";
    d.querySelector("#moveQuestionsPosition").value="after";
    d.querySelector("#applyMoveQuestionsBtn").click();
    check(s.questions.map(q=>q.id).join(",")==="batch-0,batch-2,batch-4,batch-5,batch-1,batch-3" && s.sections[1].start===2,"Bulk move preserves selected order and section boundaries");
    const batchSource=d.querySelector('[data-id="batch-1"] .question-thumb');
    const batchTarget=d.querySelector('[data-id="batch-0"]');
    const sourceRect=batchSource.getBoundingClientRect();
    const targetRect=batchTarget.getBoundingClientRect();
    const pointerOptions={pointerId:43,pointerType:"mouse",isPrimary:true,button:0,bubbles:true};
    batchSource.dispatchEvent(new w.PointerEvent("pointerdown",{...pointerOptions,clientX:sourceRect.left+20,clientY:sourceRect.top+20}));
    w.dispatchEvent(new w.PointerEvent("pointermove",{...pointerOptions,clientX:targetRect.left+5,clientY:targetRect.top+20}));
    check(d.querySelectorAll(".is-dragging").length===2,"Dragging a selected question carries the entire selection");
    w.dispatchEvent(new w.PointerEvent("pointerup",{...pointerOptions,clientX:targetRect.left+5,clientY:targetRect.top+20}));
    check(s.questions.map(q=>q.id).join(",")==="batch-1,batch-3,batch-0,batch-2,batch-4,batch-5" && s.selectedQuestionIds.size===2,"Bulk pointer drop keeps the group together and selected");
    d.querySelector("#selectAllQuestions").click();
    check(s.selectedQuestionIds.size===6 && d.querySelector("#moveSelectedBtn").disabled,"Select all includes every visible question");
    d.querySelector("#selectionModeBtn").click();
    check(s.selectedQuestionIds.size===0 && !s.selectionMode,"Exiting selection mode clears the selection");
    const tall=d.createElement("canvas");tall.width=1000;tall.height=800;
    const tc=tall.getContext("2d");tc.fillStyle="#fff";tc.fillRect(0,0,1000,800);tc.fillStyle="#17283b";tc.font="32px Arial";
    for(let line=0;line<10;line++)tc.fillText("Soru yüksekliği denemesi "+(line+1),30,55+line*70);
    w.applyDraft({questions:Array.from({length:3},(_,i)=>({id:"height-"+i,kind:"image",src:tall.toDataURL(),loaded:true,expanded:true})),sections:[{id:"height-section",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{testTitle:"Yükseklik denemesi",includeAnswerKey:false,includeOptic:false,groupName:"Grup Yok",paperSize:"a4",orientation:"portrait",pageLayout:"classic"}});
    await w.openDocumentPreview();
    const originalHeight=d.querySelector('.final-question > img').offsetHeight;
    const originalPrintWidth=d.querySelector('.final-question > img').offsetWidth;
    check(d.querySelectorAll(".paper-page").length>1,"Three full-width original questions need multiple pages");
    w.closeModal(d.querySelector("#documentModal"));
    d.querySelector("#selectionModeBtn").click();
    d.querySelector("#selectAllQuestions").click();
    d.querySelector("#heightSelectedBtn").click();
    d.querySelector("#questionHeightRange").value="40";
    d.querySelector("#questionHeightRange").dispatchEvent(new w.Event("input",{bubbles:true}));
    check(d.querySelector("#questionHeightValue").value==="40" && w.getComputedStyle(d.querySelector("#questionHeightRange")).paddingLeft==="0px","Height slider stays in sync and has no inset");
    d.querySelector("#applyQuestionHeightBtn").click();
    await w.openDocumentPreview();
    check(d.querySelectorAll(".paper-page").length===1 && d.querySelectorAll(".final-question").length===3,"Three vertically reduced full-width questions fit on one page");
    const reduced=d.querySelector('.final-question > img');
    check(Math.abs(reduced.offsetHeight/originalHeight-.4)<.01 && reduced.offsetWidth===originalPrintWidth,"Height changes preserve the question width");
    check([...d.querySelectorAll(".final-question")].every(q=>q.getBoundingClientRect().bottom<q.closest(".paper-page").querySelector("footer").getBoundingClientRect().top),"Resized questions stay above the footer");
    const savedQuestions=JSON.parse(JSON.stringify(s.questions));
    w.applyDraft({questions:savedQuestions,sections:[{id:"height-section",start:0,title:""}]});
    check(s.questions.every(q=>q.printHeightPercent===40),"Saved question packages retain custom heights");
    w.closeModal(d.querySelector("#documentModal"));
    await w.openQuestionHeightModal(["height-0"]);
    d.querySelector("#questionHeightValue").value="150";
    d.querySelector("#questionHeightValue").dispatchEvent(new w.Event("input",{bubbles:true}));
    d.querySelector("#applyQuestionHeightBtn").click();
    await w.openDocumentPreview();
    check(d.querySelector('.final-question > img').offsetHeight>originalHeight,"Question height can also be increased");
    w.closeModal(d.querySelector("#documentModal"));

    d.querySelector("#openEditorBtn").click();
    d.querySelector("#questionEditor").innerHTML="<p>Örnek soru</p>";
    d.querySelector("#insertTableBtn").click();
    check(!d.querySelector("#tablePickerPopover").classList.contains("hidden"),"Table grid picker opens instead of inserting a fixed 2x2 table");
    d.querySelector("#tableRowsInput").value="3";
    d.querySelector("#tableColsInput").value="4";
    d.querySelector("#tableHeaderToggle").checked=true;
    d.querySelector("#confirmInsertTableBtn").click();
    const insertedTable=d.querySelector("#questionEditor .editor-insert-table");
    check(!!insertedTable && insertedTable.querySelectorAll("thead tr").length===1 && insertedTable.querySelectorAll("tbody tr").length===3 && insertedTable.querySelectorAll("tbody tr:first-child td").length===4,"Custom 3x4 table with header inserts accurately");
    d.querySelector("#insertSigmaBtn").click();
    d.querySelector("#eqNumInput").value="3";
    d.querySelector("#eqDenInput").value="4";
    d.querySelector("#confirmInsertEquationBtn").click();
    check(d.querySelector("#questionEditor .math-frac .math-num")?.textContent==="3" && d.querySelector("#questionEditor .math-frac .math-den")?.textContent==="4","Fraction equation builder inserts formatted fraction");
    d.querySelector("#insertOmegaBtn").click();
    d.querySelector('[data-insert-symbol="π"]').click();
    check(d.querySelector("#questionEditor").textContent.includes("π"),"Symbol palette inserts math symbol at cursor");
    d.querySelector("#openDrawingBtn").click();
    d.querySelector('[data-tool="rightTriangle"]').click();
    const drawCanvas=d.querySelector("#drawingCanvas");
    const drawRect=drawCanvas.getBoundingClientRect();
    drawCanvas.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerId:11,clientX:drawRect.left+drawRect.width*.2,clientY:drawRect.top+drawRect.height*.2}));
    drawCanvas.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerId:11,clientX:drawRect.left+drawRect.width*.5,clientY:drawRect.top+drawRect.height*.5}));
    check(s.drawingPreview!==null && s.drawingPreview.type==="rightTriangle","Drawing studio renders live shape preview while dragging");
    drawCanvas.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerId:11,clientX:drawRect.left+drawRect.width*.5,clientY:drawRect.top+drawRect.height*.5}));
    check(s.drawingItems.length===1,"Completed drawing shape commits to vector history");
    d.querySelector("#drawingUndoBtn").click();
    check(s.drawingItems.length===0,"Drawing undo removes last vector shape");
    d.querySelector("#drawingRedoBtn").click();
    check(s.drawingItems.length===1,"Drawing redo restores vector shape");
    d.querySelector('[data-tool="free"]').click();
    drawCanvas.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerId:12,clientX:drawRect.left+drawRect.width*.25,clientY:drawRect.top+drawRect.height*.6}));
    drawCanvas.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerId:12,clientX:drawRect.left+drawRect.width*.32,clientY:drawRect.top+drawRect.height*.66}));
    drawCanvas.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerId:12,clientX:drawRect.left+drawRect.width*.4,clientY:drawRect.top+drawRect.height*.62}));
    drawCanvas.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerId:12,clientX:drawRect.left+drawRect.width*.4,clientY:drawRect.top+drawRect.height*.62}));
    check(s.drawingItems.length===2 && s.drawingItems[1].points.length>=3,"Freehand pen captures continuous pointer path");
    const origTriStartX=s.drawingItems[0].start.x;
    d.querySelector('[data-tool="select"]').click();
    drawCanvas.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerId:13,clientX:drawRect.left+drawRect.width*.35,clientY:drawRect.top+drawRect.height*.4}));
    check(s.selectedDrawingIndex===0,"Taşı tool selects drawn shape on click");
    drawCanvas.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerId:13,clientX:drawRect.left+drawRect.width*.45,clientY:drawRect.top+drawRect.height*.48}));
    drawCanvas.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerId:13,clientX:drawRect.left+drawRect.width*.45,clientY:drawRect.top+drawRect.height*.48}));
    check(s.drawingItems[0].start.x>origTriStartX,"Taşı tool moves selected shape smoothly");
    d.querySelector("#drawingUndoBtn").click();
    check(s.drawingItems[0].start.x===origTriStartX,"Undo restores moved shape position");
    d.querySelector("#drawingRedoBtn").click();
    check(s.drawingItems[0].start.x>origTriStartX,"Redo re-applies shape move");
    d.querySelector("#drawingDuplicateBtn").click();
    check(s.drawingItems.length===3,"Duplicate clones selected shape");
    d.querySelector("#drawingDeleteSelectedBtn").click();
    check(s.drawingItems.length===2,"Delete removes selected shape");
    d.querySelector("#insertDrawingBtn").click();
    const drawnImg=d.querySelector("#questionEditor img.editor-drawing-img");
    await new Promise(resolve=>{if(drawnImg.complete)resolve();else drawnImg.onload=resolve;});
    check(!!drawnImg && drawnImg.naturalWidth>80 && drawnImg.naturalWidth<drawCanvas.width*2 && !!drawnImg.dataset.drawingItems,"Drawing exports as tightly auto-cropped crisp image with vector data");
    drawnImg.click();
    check(!d.querySelector("#editorContextBar").classList.contains("hidden") && !d.querySelector("#reeditDrawingBtn").classList.contains("hidden"),"Clicking embedded drawing opens contextual re-edit bar");
    d.querySelector("#reeditDrawingBtn").click();
    check(!d.querySelector("#drawingModal").classList.contains("hidden") && s.drawingItems.length===2,"Re-editing embedded drawing reloads its vector shapes");
    d.querySelector("#closeDrawingBtn").click();
    const tableCell=d.querySelector("#questionEditor .editor-insert-table tbody td");
    tableCell.click();
    d.querySelector('[data-table-action="add-row"]').click();
    d.querySelector('[data-table-action="add-col"]').click();
    check(d.querySelectorAll("#questionEditor .editor-insert-table tbody tr").length===4 && d.querySelectorAll("#questionEditor .editor-insert-table tbody tr:first-child td").length===5,"Contextual table bar adds rows and columns");
    d.querySelector("#uploadEditorQuestionBtn").click();
    const manualEditBtn=d.querySelector('.question-card [data-card-action="edit-manual"]');
    check(!!manualEditBtn,"Manual question card has edit button");
    manualEditBtn.click();
    check(!d.querySelector("#editorModal").classList.contains("hidden") && d.querySelector("#questionEditor").textContent.includes("Örnek soru"),"Clicking manual card edit re-opens question in editor");
    w.closeModal(d.querySelector("#editorModal"));

    // 2-week new feature promo badges and animated What's New modal
    check(w.isNewFeaturePromoActive(Date.parse("2026-12-25T12:00:00+03:00"))===true && w.isNewFeaturePromoActive(Date.parse("2027-01-10T12:00:00+03:00"))===false,"2-week new feature promo window expires automatically");
    w.applyNewFeaturePromoState(Date.parse("2027-01-10T12:00:00+03:00"));
    check(w.getComputedStyle(d.querySelector("#whatsNewBtn .new-feature-badge")).display==="none","Expired promo hides YENİ badges automatically");
    w.applyNewFeaturePromoState();
    check(w.getComputedStyle(d.querySelector("#whatsNewBtn .new-feature-badge")).display!=="none","Active promo displays YENİ badges");
    try {
      d.querySelector("#whatsNewBtn").click();
      check(!d.querySelector("#whatsNewModal").classList.contains("hidden"),"Yenilikler button opens YENİ ÖZELLİK modal");
      d.querySelector('[data-whats-new-select="customoptic"]').click();
      check(!d.querySelector('[data-whats-new-pane="customoptic"]').hidden && d.querySelector('[data-whats-new-pane="autodetect"]').hidden,"What's New tabs switch animated feature panes");
      d.querySelector("#dismissWhatsNewForeverBtn").click();
      check(d.querySelector("#whatsNewModal").classList.contains("hidden") && w.localStorage.getItem("aren-sinav-whats-new-20261220")==="1","Tekrar Gösterme closes modal and persists dismissal");
    } finally {
      try { w.localStorage.removeItem("aren-sinav-whats-new-20261220"); } catch {}
      try { w.sessionStorage.removeItem("aren-sinav-whats-new-session-20261220"); } catch {}
    }

    // Custom optical form upload & placement
    w.applyDraft({questions:Array.from({length:4},(_,i)=>({id:"co-"+i,kind:"manual",html:"<p>Örnek soru "+i+"</p>",loaded:true,answer:"A"})),sections:[{id:"co-sec",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false},customOptic:{mode:"custom",src:source,name:"okul-optik.png",widthPercent:75,placement:"firstPageBottom"}},fields:{paperSize:"a4",orientation:"portrait",pageLayout:"classic",includeAnswerKey:false,includeOptic:true,groupName:"Grup Yok"}});
    check(!d.querySelector("#opticCustomPanel").classList.contains("hidden") && !d.querySelector("#opticCustomControls").classList.contains("hidden"),"Custom optical form panel opens when selected");
    await w.openDocumentPreview();
    const pinnedImg=d.querySelector('.paper-page[data-page="1"] .final-optic-custom img');
    check(Boolean(pinnedImg) && pinnedImg.style.width==="75%" && !d.querySelector(".optic-row"),"Custom optical form pins to Page 1 bottom at 75% without auto bubbles");
    check([...d.querySelectorAll(".paper-content")].every(content=>content.getBoundingClientRect().bottom<content.closest(".paper-page").querySelector("footer").getBoundingClientRect().top),"Pinned custom optical form clears Page 1 footer");
    s.settings.customOptic.placement="newPage";
    await w.refreshDocumentPreview();
    const npPages=[...d.querySelectorAll(".paper-page")];
    check(npPages.length>=2 && Boolean(npPages[npPages.length-1].querySelector(".final-optic-custom")),"Custom optical form newPage placement puts it on its own page");
    w.closeModal(d.querySelector("#documentModal"));

    // Smart auto-fit pagination
    const tallCanvas=document.createElement("canvas");tallCanvas.width=420;tallCanvas.height=500;
    const tCtx=tallCanvas.getContext("2d");tCtx.fillStyle="#ffffff";tCtx.fillRect(0,0,420,500);tCtx.fillStyle="#1e293b";tCtx.fillRect(24,24,372,452);
    const tallSrc=tallCanvas.toDataURL("image/png");
    w.applyDraft({questions:Array.from({length:6},(_,i)=>({id:"fit-"+i,kind:"image",src:tallSrc,loaded:true,answer:"B"})),sections:[{id:"fit-sec",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{paperSize:"a4",orientation:"portrait",pageLayout:"classic",columnCount:"2",includeAnswerKey:false,includeOptic:false,groupName:"Grup Yok",autoFitMode:"standard"}});
    check(s.settings.customOptic.mode==="auto" && d.querySelector("#autoFitMode").value==="standard","applyDraft resets customOptic and autoFitMode cleanly");
    await w.openDocumentPreview();
    const stdCount=d.querySelectorAll(".paper-page").length;
    d.querySelector("#docAutoFitSelect").value="fit-1";
    d.querySelector("#docAutoFitSelect").dispatchEvent(new w.Event("change",{bubbles:true}));
    const fitWaitStart=Date.now();
    await new Promise(resolve=>setTimeout(resolve,80));
    while ((d.querySelector("#docAutoFitSelect").disabled || d.querySelector(".paper-loading")) && Date.now()-fitWaitStart<8000) await new Promise(resolve=>setTimeout(resolve,40));
    const fit1Count=d.querySelectorAll(".paper-page").length;
    check(stdCount>=2 && fit1Count===1,`Auto-fit 1-page mode collapses multi-page test onto 1 page (${stdCount} -> ${fit1Count})`);
    check([...d.querySelectorAll(".paper-content")].every(content=>content.getBoundingClientRect().bottom<content.closest(".paper-page").querySelector("footer").getBoundingClientRect().top),"Auto-fit page clears footer");
    w.closeModal(d.querySelector("#documentModal"));

    // PDF one-click auto-detect questions (2-column page with central divider)
    const examCanvas=document.createElement("canvas");examCanvas.width=800;examCanvas.height=1100;
    const eCtx=examCanvas.getContext("2d");eCtx.fillStyle="#ffffff";eCtx.fillRect(0,0,800,1100);
    eCtx.fillStyle="#111827";eCtx.fillRect(399,60,2,980);
    const drawBlock=(x,y)=>{for(let r=0;r<5;r++)eCtx.fillRect(x,y+r*22,290,10);};
    drawBlock(55,140);drawBlock(55,540);drawBlock(455,140);drawBlock(455,540);
    const examBlob=await new Promise(resolve=>examCanvas.toBlob(resolve,"image/png"));
    const examFile=new w.File([examBlob],"auto-detect-test.png",{type:"image/png"});
    w.applyDraft({questions:[],sections:[{id:"ad-sec",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{}});
    await w.loadCropSources([examFile],true);
    const waitStart=Date.now();
    while ((s.cropRendering || !d.querySelector("#pdfCanvas").width) && Date.now()-waitStart<5000) await new Promise(resolve=>setTimeout(resolve,30));
    await new Promise(resolve=>setTimeout(resolve,120));
    d.querySelector("#autoDetectCropsBtn").click();
    const detected=s.questions.filter(q=>q.source==="auto-detect-test.png");
    check(detected.length===4 && detected.every(q=>!q.loaded),`Auto-detect finds all 4 questions on a 2-column page as pending crops (got ${detected.length})`);
    check(detected[0].box.x<0.45 && detected[1].box.x<0.45 && detected[0].box.y<detected[1].box.y && detected[2].box.x>0.5 && detected[3].box.x>0.5 && detected[2].box.y<detected[3].box.y,"Auto-detect orders boxes in 2-column reading order");
    d.querySelector("#autoDetectCropsBtn").click();
    check(s.questions.filter(q=>q.source==="auto-detect-test.png").length===4,"Running auto-detect twice adds no duplicate crops");
    d.querySelector("#uploadPdfQuestionsBtn").click();
    check(s.questions.filter(q=>q.source==="auto-detect-test.png" && q.loaded).length===4,"Uploading auto-detected crops loads all 4 questions");
    d.querySelector("#closePdfBtn").click();
    d.querySelector("#dockPreviewBtn").click();
    check(!d.querySelector("#documentModal").classList.contains("hidden"),"Dock PDF Al shortcut opens document preview");
    w.closeModal(d.querySelector("#documentModal"));

    // Mobile above-the-fold layout check (390x844)
    w.applyDraft({questions:[],sections:[{id:"m-sec",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{}});
    const prevFrameW=frame.style.width;
    const prevFrameH=frame.style.height;
    try {
      frame.style.width="390px";
      frame.style.height="844px";
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const workRect=d.querySelector(".work-area").getBoundingClientRect();
      const inspRect=d.querySelector(".left-panel.studio-inspector").getBoundingClientRect();
      check(workRect.top<inspRect.top,"Mobile places question picker above exam settings");
      const cards=[...d.querySelectorAll(".drop-actions .action-card")];
      check(cards.length===4 && cards.every(card=>{const r=card.getBoundingClientRect();return r.bottom<=844 && r.left>=0 && r.right<=390;}),"All 4 question-adding cards fit above the fold on 390x844 mobile");
      const modeTabsRect=d.querySelector(".left-panel.studio-inspector .mode-tabs").getBoundingClientRect();
      check(modeTabsRect.bottom<=844,`Exam studio mode tabs also fit above the fold on 390x844 mobile (bottom=${Math.round(modeTabsRect.bottom)})`);
    } finally {
      frame.style.width=prevFrameW;
      frame.style.height=prevFrameH;
    }

    // Framed 2-column question cards, touch-scroll safety, shrink-move drag UX & fixed mobile dock
    w.applyDraft({questions:Array.from({length:12},(_,i)=>({id:"ux-"+i,kind:"image",src:source,loaded:true,answer:["A","B","C","D","E"][i%5]})),sections:[{id:"ux-sec",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{}});
    const prevFW2=frame.style.width;
    const prevFH2=frame.style.height;
    try {
      frame.style.width="390px";
      frame.style.height="844px";
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const card0=d.querySelector('.question-card[data-id="ux-0"]');
      const card1=d.querySelector('.question-card[data-id="ux-1"]');
      const card0Rect=card0.getBoundingClientRect();
      const card1Rect=card1.getBoundingClientRect();
      check(Math.abs(card0Rect.top-card1Rect.top)<4 && card1Rect.left>=card0Rect.right,`Mobile renders 2 question cards side-by-side (c0.right=${Math.round(card0Rect.right)}, c1.left=${Math.round(card1Rect.left)})`);
      const toolsRect=card0.querySelector(".card-tools").getBoundingClientRect();
      const topToolsRect=card0.querySelector(".card-top-tools").getBoundingClientRect();
      const answerRowRect=card0.querySelector(".answer-row").getBoundingClientRect();
      const cardBorder=parseFloat(w.getComputedStyle(card0).borderTopWidth||"0");
      check(cardBorder>=1.5 && toolsRect.left>=card0Rect.left-1 && toolsRect.right<=card0Rect.right+1 && toolsRect.top>=card0Rect.top-1 && toolsRect.bottom<=card0Rect.bottom+1 && topToolsRect.left>=card0Rect.left-1 && topToolsRect.right<=card0Rect.right+1 && topToolsRect.top>=card0Rect.top-1 && topToolsRect.bottom<=card0Rect.bottom+1 && answerRowRect.left>=card0Rect.left-1 && answerRowRect.right<=card0Rect.right+1 && answerRowRect.bottom<=card0Rect.bottom+1,"Framed 2-column question card encloses both toolbars and answer row inside its border on 390px");

      // Narrow 360px phone check for zero overflow
      frame.style.width="360px";
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const c0Narrow=card0.getBoundingClientRect();
      const c1Narrow=card1.getBoundingClientRect();
      const tNarrow=card0.querySelector(".card-tools").getBoundingClientRect();
      const ttNarrow=card0.querySelector(".card-top-tools").getBoundingClientRect();
      const arNarrow=card0.querySelector(".answer-row").getBoundingClientRect();
      check(Math.abs(c0Narrow.top-c1Narrow.top)<4 && c1Narrow.left>=c0Narrow.right && tNarrow.right<=c0Narrow.right+1 && ttNarrow.right<=c0Narrow.right+1 && arNarrow.right<=c0Narrow.right+1 && d.documentElement.scrollWidth<=361,"2-column framed cards have zero horizontal overflow on 360px phone");
      const dockNarrow=d.querySelector("#floatingDock");
      const dockNarrowRect=dockNarrow.getBoundingClientRect();
      const jumpBtnNarrow=d.querySelector("#dockSettingsJumpBtn");
      const prevBtnNarrow=d.querySelector("#dockPreviewBtn");
      check(dockNarrowRect.left>=0 && dockNarrowRect.right<=360 && dockNarrowRect.height<=54 && jumpBtnNarrow.getBoundingClientRect().right<=prevBtnNarrow.getBoundingClientRect().left+2,"Fixed bottom dock fits on a single row at 360px phone width");

      // Restore 390x844 for touch + scroll + jump tests
      frame.style.width="390px";
      frame.style.height="844px";
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const dock=d.querySelector("#floatingDock");
      const jumpBtn=d.querySelector("#dockSettingsJumpBtn");
      check(w.getComputedStyle(dock).position==="fixed" && w.getComputedStyle(jumpBtn).display!=="none" && d.querySelector("#dockSettingsJumpText").textContent==="Ayarlar","Mobile bottom dock is fixed and shows labeled Ayarlar jump button");
      const dockBeforeScroll=dock.getBoundingClientRect();
      w.scrollTo(0,350);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const dockAfterScroll=dock.getBoundingClientRect();
      check(Math.abs(dockBeforeScroll.bottom-dockAfterScroll.bottom)<2 && dockAfterScroll.bottom<=844,"Fixed bottom dock stays pinned during vertical scrolling");
      const inspector=d.querySelector(".left-panel.studio-inspector");
      inspector.scrollIntoView({behavior:"instant",block:"start"});
      w.dispatchEvent(new w.Event("scroll"));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      check(jumpBtn.classList.contains("is-up") && d.querySelector("#dockSettingsJumpText").textContent==="Sorular","Jump button flips to ↑ Sorular when scrolled to Sınav Stüdyosu");
      w.scrollTo(0,d.documentElement.scrollHeight);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const maxDockRect=dock.getBoundingClientRect();
      const maxPrepRect=d.querySelector("#preparePaperBtn").getBoundingClientRect();
      check(maxPrepRect.bottom<=maxDockRect.top+1,`Bottom clearance prevents fixed dock from covering #preparePaperBtn (btn=${Math.round(maxPrepRect.bottom)}, dock=${Math.round(maxDockRect.top)})`);
      w.scrollTo(0,0);
      w.dispatchEvent(new w.Event("scroll"));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

      const thumb0=card0.querySelector(".question-thumb");
      check(w.getComputedStyle(thumb0).touchAction==="pan-y","Question thumbnail allows vertical touch scrolling");
      const tRect=thumb0.getBoundingClientRect();
      thumb0.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerType:"touch",pointerId:71,clientX:tRect.left+20,clientY:tRect.top+20}));
      w.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerType:"touch",pointerId:71,clientX:tRect.left+20,clientY:tRect.top+80}));
      check(!card0.classList.contains("is-dragging"),"Swiping on thumbnail with touch does not accidentally drag question");
      w.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerType:"touch",pointerId:71,clientX:tRect.left+20,clientY:tRect.top+80}));
      const idleWidth=card0.getBoundingClientRect().width;
      const handle0=card0.querySelector("[data-drag-handle]");
      const hRect=handle0.getBoundingClientRect();
      const c1Rect=card1.getBoundingClientRect();
      handle0.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerType:"touch",pointerId:72,clientX:hRect.left+12,clientY:hRect.top+12}));
      w.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerType:"touch",pointerId:72,clientX:c1Rect.left+c1Rect.width*0.75,clientY:c1Rect.top+c1Rect.height*0.6}));
      await new Promise(resolve=>setTimeout(resolve,260));
      const dragWidth=card0.getBoundingClientRect().width;
      const dragBadge=card0.querySelector(".card-drag-badge");
      const ghost=d.querySelector("#questionDragGhost");
      check(card0.classList.contains("is-dragging") && dragWidth<idleWidth*0.92 && w.getComputedStyle(dragBadge).display!=="none" && Boolean(ghost),`Dragging handle shrinks card, shows move badge, and displays floating ghost (${Math.round(idleWidth)}->${Math.round(dragWidth)})`);
      w.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerType:"touch",pointerId:72,clientX:c1Rect.left+c1Rect.width*0.75,clientY:c1Rect.top+c1Rect.height*0.6}));
      check(!d.querySelector("#questionDragGhost") && s.questions[1].id==="ux-0","Releasing drag removes ghost and reorders question");
    } finally {
      frame.style.width=prevFW2;
      frame.style.height=prevFH2;
    }

    // Mobile Soru Yazım Editörü button bounds (390x844 & keyboard-open 360x420)
    const prevFW3=frame.style.width;
    const prevFH3=frame.style.height;
    try {
      frame.style.width="390px";
      frame.style.height="844px";
      w.openEditor();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const edModal=d.querySelector("#editorModal .editor-modal");
      const mRect390=edModal.getBoundingClientRect();
      const headBtns=[...d.querySelectorAll("#editorModal .editor-header-actions > button, #editorModal .editor-header-actions .menu-wrap > button")];
      const toolBtns=[...d.querySelectorAll("#editorModal .editor-toolbar button")];
      const badRects=(btns,mr)=>btns.filter(b=>{const r=b.getBoundingClientRect();return r.top<mr.top-1||r.bottom>mr.bottom+1||r.left<mr.left-1||r.right>mr.right+1;}).map(b=>{const r=b.getBoundingClientRect();return `${b.id||b.dataset.command||"btn"}[l=${Math.round(r.left)},r=${Math.round(r.right)},t=${Math.round(r.top)},b=${Math.round(r.bottom)} vs m=${Math.round(mr.left)}..${Math.round(mr.right)},${Math.round(mr.top)}..${Math.round(mr.bottom)}]`;}).join("; ");
      const hbBad=badRects(headBtns,mRect390);
      const tbBad=badRects(toolBtns,mRect390);
      check(!hbBad,`Editor header buttons stay cleanly inside modal on 390x844${hbBad?" ("+hbBad+")":""}`);
      check(!tbBad,`Editor toolbar buttons stay cleanly inside modal on 390x844${tbBad?" ("+tbBad+")":""}`);
      const subRect=d.querySelector('#editorModal button[data-command="subscript"] sub').getBoundingClientRect();
      const supRect=d.querySelector('#editorModal button[data-command="superscript"] sup').getBoundingClientRect();
      check(subRect.top>supRect.top+3,`Subscript sits lower than superscript in toolbar (sub=${Math.round(subRect.top)}, sup=${Math.round(supRect.top)})`);

      frame.style.width="360px";
      frame.style.height="420px";
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const mRectKbd=edModal.getBoundingClientRect();
      const hbBadKbd=badRects(headBtns,mRectKbd);
      const tbBadKbd=badRects(toolBtns,mRectKbd);
      check(!hbBadKbd,`Editor header buttons remain unclipped with phone keyboard open (360x420)${hbBadKbd?" ("+hbBadKbd+")":""}`);
      check(!tbBadKbd,`Editor toolbar buttons remain unclipped with phone keyboard open (360x420)${tbBadKbd?" ("+tbBadKbd+")":""}`);
      d.querySelector("#closeEditorBtn").click();
    } finally {
      frame.style.width=prevFW3;
      frame.style.height=prevFH3;
    }

    // Tap-to-arm [✥] + card press-and-hold drag UX
    w.applyDraft({questions:Array.from({length:4},(_,i)=>({id:"arm-"+i,kind:"image",src:source,loaded:true,answer:["A","B","C","D"][i]})),sections:[{id:"arm-sec",start:0,title:""}],settings:{globalGap:0,watermark:{enabled:false}},fields:{}});
    const prevFW4=frame.style.width;
    const prevFH4=frame.style.height;
    try {
      frame.style.width="390px";
      frame.style.height="844px";
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const a0=d.querySelector('.question-card[data-id="arm-0"]');
      const a1=d.querySelector('.question-card[data-id="arm-1"]');
      const handleA0=a0.querySelector("[data-drag-handle]");
      const haRect=handleA0.getBoundingClientRect();
      handleA0.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerType:"touch",pointerId:81,clientX:haRect.left+10,clientY:haRect.top+10}));
      w.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerType:"touch",pointerId:81,clientX:haRect.left+10,clientY:haRect.top+10}));
      check(a0.classList.contains("is-move-armed"),"Tapping move handle arms question card for dragging");

      const th0=a0.querySelector(".question-thumb");
      const th0Rect=th0.getBoundingClientRect();
      const a1Rect=a1.getBoundingClientRect();
      th0.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerType:"touch",pointerId:82,clientX:th0Rect.left+20,clientY:th0Rect.top+20}));
      w.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerType:"touch",pointerId:82,clientX:a1Rect.left+a1Rect.width*0.75,clientY:a1Rect.top+a1Rect.height*0.6}));
      await new Promise(resolve=>setTimeout(resolve,260));
      check(a0.classList.contains("is-dragging"),"Armed question can be dragged directly from its thumbnail");
      w.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerType:"touch",pointerId:82,clientX:a1Rect.left+a1Rect.width*0.75,clientY:a1Rect.top+a1Rect.height*0.6}));
      check(s.questions[1].id==="arm-0" && !d.querySelector('.question-card.is-move-armed'),"Dropping armed question reorders it and disarms move mode");

      const b0=d.querySelector('.question-card[data-id="arm-1"]');
      const b1=d.querySelector('.question-card[data-id="arm-0"]');
      const bTh=b0.querySelector(".question-thumb");
      const bThRect=bTh.getBoundingClientRect();
      const b1Rect=b1.getBoundingClientRect();
      bTh.dispatchEvent(new w.PointerEvent("pointerdown",{bubbles:true,button:0,isPrimary:true,pointerType:"touch",pointerId:83,clientX:bThRect.left+20,clientY:bThRect.top+20}));
      await new Promise(resolve=>setTimeout(resolve,450));
      check(b0.classList.contains("is-dragging"),"Stationary long-press on thumbnail activates drag mode");
      w.dispatchEvent(new w.PointerEvent("pointermove",{bubbles:true,pointerType:"touch",pointerId:83,clientX:b1Rect.left+b1Rect.width*0.75,clientY:b1Rect.top+b1Rect.height*0.6}));
      w.dispatchEvent(new w.PointerEvent("pointerup",{bubbles:true,pointerType:"touch",pointerId:83,clientX:b1Rect.left+b1Rect.width*0.75,clientY:b1Rect.top+b1Rect.height*0.6}));
      check(s.questions[1].id==="arm-1","Long-press drag reorders question cleanly");
    } finally {
      frame.style.width=prevFW4;
      frame.style.height=prevFH4;
    }

    // Workspace auto-persist across real page reload
    w.applyDraft({
      questions:[
        {id:"persist-0",kind:"image",src:source,loaded:true,answer:"C"},
        {id:"persist-1",kind:"image",src:source,loaded:true,answer:"E"},
        {id:"persist-2",kind:"manual",html:"<p>Kalıcı soru testi</p>",loaded:true,answer:""},
      ],
      sections:[{id:"persist-sec",start:0,title:""}],
      settings:{globalGap:0,watermark:{enabled:false}},
      fields:{testTitle:"Yenileme Koruma Testi"},
    });
    d.querySelector("#testTitle").dispatchEvent(new w.Event("input",{bubbles:true}));
    await w.persistWorkspaceDraftNow();
    await new Promise((resolve)=>{
      frame.addEventListener("load",resolve,{once:true});
      frame.contentWindow.location.reload();
    });
    const w2=frame.contentWindow;
    await w2.__workspaceInitPromise;
    const d2=w2.document;
    const s2=w2.eval("state");
    check(
      s2.questions.length===3 &&
      s2.questions[0].answer==="C" &&
      s2.questions[1].answer==="E" &&
      d2.querySelector("#testTitle").value==="Yenileme Koruma Testi" &&
      d2.querySelector("#loadedCountText").textContent==="3 öğe yüklendi",
      "Questions, answers and exam title persist automatically across real page reload"
    );
    check(
      s2.lastImageEditTool==="pen" &&
      s2.lastCropEditMode==="pen" &&
      s2.cropToolSizes.erase===34 &&
      s2.cropToolSizes.pen===11 &&
      s2.cropToolColor==="#dc2626",
      "Image/crop edit tool, sizes and color persist across real page reload"
    );
    d2.querySelector('.question-card[data-id="persist-0"] [data-card-action="edit-image"]').click();
    await waitForImageEditor(w2);
    check(
      s2.imageEditor.mode==="pen" &&
      d2.querySelector('#questionImageSize').value==="11" &&
      d2.querySelector('#questionImageColor').value==="#dc2626",
      "Reopened image editor after reload starts with last saved tool, size and color"
    );
    d2.querySelector('[data-image-mode="erase"]').click();
    check(d2.querySelector('#questionImageSize').value==="34","Eraser keeps saved size after reload");
    d2.querySelector('#cancelQuestionImageBtn').click();
    w2.resetImageEditPrefs();
    await w2.clearStoredWorkspaceDraft();

    // SEO, Open Graph preview card & one-tap share checks
    const metaDesc=d2.querySelector('meta[name="description"]')?.getAttribute("content")||"";
    const ogImg=d2.querySelector('meta[property="og:image"]')?.getAttribute("content")||"";
    const ldJson=d2.querySelector('script[type="application/ld+json"]')?.textContent||"";
    check(metaDesc.length>50 && ogImg.endsWith("/og-preview.png") && ldJson.includes("WebApplication"),"SEO meta description, Open Graph image and JSON-LD schema are present");
    check(Boolean(d2.querySelector("#shareAppBtn")) && Boolean(d2.querySelector("#sideShareAppBtn")) && Boolean(d2.querySelector(".footer-github-link")),"Share buttons and GitHub star link are present");
    const origShare=w2.navigator.share;
    let sharedPayload=null;
    try {
      Object.defineProperty(w2.navigator,"share",{configurable:true,value:async(data)=>{sharedPayload=data;}});
      await w2.shareAppLink();
      check(Boolean(sharedPayload) && sharedPayload.url==="https://gokhankey.github.io/test-olusturucu/","shareAppLink invokes Web Share API with public app URL");
    } finally {
      Object.defineProperty(w2.navigator,"share",{configurable:true,value:origShare});
    }

    result.textContent=output.join("\n")+"\nALL CHECKS PASSED";
  } catch(error) {result.textContent=output.join("\n")+"\nERROR: "+error.stack;}
};
