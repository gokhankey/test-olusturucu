# Changelog

Notable project changes are recorded here.

## Unreleased

- Added a **YENİ ÖZELLİK** walkthrough modal with animated feature demos, **Tekrar Gösterme** preference, and automatic 2-week **YENİ** badges (expiring on `2027-01-04`).
- Added one-click **Otomatik Seç** question block detection in the PDF/image cropper (supports 1-column and 2-column pages with deduplication).
- Added **Soru yerleşimi** smart auto-fit and balanced pagination (`standard`, `balanced`, `fit-auto`, `fit-1`, `fit-2`) synced between the main inspector and the live PDF preview sidebar.
- Added **Kendi optiğini yükle** custom optical form upload (`PNG`, `JPG`, `WebP`, or `PDF` page 1) with width slider and placement options (`inline`, `newPage`, `firstPageBottom`).
- Added **Taşı** (`select`) vector tool to **Çizim Stüdyosu** with hit-testing, drag-to-move, corner/endpoint resize handles, live property updates, duplicate (`Ctrl+D`), delete (`Delete`), and snapshot Undo/Redo.
- Upgraded **Çizim Stüdyosu** geometry rendering with sharp mitered arrowheads, 4-way textbook coordinate axes (`x`, `y`, `O`), clean minor/major grid without a misleading center cross, live angle readout with 90° auto-mark, and additional shapes (`parallelogram`, `trapezoid`, `pentagon`).
- Added contextual table (`+ Satır`, `+ Sütun`, delete row/col/table) and image/drawing (`Çizimi Düzenle`, size, alignment) actions in **Soru Yazım Editörü**, plus manual question re-editing from cards.
- Upgraded **Soru Yazım Editörü** with an interactive table grid picker (rows, columns, and optional header row), a live fraction/root/power equation builder, categorized math symbol palette, choice templates (A–D / A–E), and fixed header tools menu.
- Rebuilt **Çizim Stüdyosu** with vector shape history, real-time drag preview, smooth freehand pen, grid snapping, Undo/Redo/Clear, inline text/label popover, coordinate axes & right-triangle tools, and tight 2× auto-cropped PNG export.
- Rebranded the application to **Aren Sınav Atölyesi** and redesigned the interface with an original Modern Studio layout (light topbar, left question canvas, right tabbed inspector) and Aren Academy Editorial palette, along with refreshed Turkish UI copy.
- Added five exam page layout templates (`classic`, `academic`, `ribbon`, `form`, `minimal`) with live layout preview.
- Added multi-question batch selection and layout controls (expand/collapse width, height adjustment, and batch move).
- Added pen and text annotation tools and single/bulk PDF removal in the crop workspace.
- Fixed pagination, layout, cropping, and PDF export issues and expanded browser regression checks.
- Added the MIT License for the project.
- Expanded project documentation in Turkish and English.
- Documented the local-first data model and browser storage behavior.
- Added contribution and security reporting guidance.
- Added automated static checks for JavaScript syntax, local app assets, PWA icons, Service Worker cache entries, and bundled dependency license files.
- Added a Playwright runner to execute the existing browser regression suite in headless Chromium.
- Added GitHub issue forms for bug reports and feature requests.
- Documented the automated and manual browser regression workflows.

## Existing application capabilities

The current application includes PDF/image cropping, a question editor, question ordering and sections, exam layout settings, answer keys, optical forms, watermarks, PDF export, and PWA caching. See the README for details.
