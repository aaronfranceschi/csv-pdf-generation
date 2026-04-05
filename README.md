# Interview PDFs

CSV-driven **Letter** PDFs from `template.html`: cover, article, and bio merged into one file per interview row. Rendering uses headless Chromium (Playwright); PDFs are merged with **pdf-lib**.

## Setup

```bash
npm install
npx playwright install chromium
```

## Web app (Next.js)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Upload a CSV or run **Generate** to use the default `sample-data.csv`. PDFs are written under `output/` and listed after each successful run.

```bash
npm run build   # production Next.js build
npm start       # production server (after build)
```

## CLI (no UI)

```bash
npm run generate-pdfs
```

Same as `node generatePdf.js`. Reads `sample-data.csv` unless you pass another path:

```bash
node generatePdf.js path/to/export.csv
```

One PDF per data row, named from the **Interview Guest** column, saved under **`output/`**. Temporary HTML and intermediate PDFs are removed after a successful run.

## CSV columns

The pipeline expects export-style columns (see `sample-data.csv`), including **Interview Guest**, **Job Title**, **Company**, **Main Image**, **Pull Quote Primary**, **Post Body**, **Bio**, etc. Rows map to template placeholders and `generatePdf.js` (`csvRowToData`).

## Template

**`template.html`** holds **two** HTML documents in one file, separated by:

```html
<!-- pdf:template:content -->
```

Cover and feature quote first; articles and bio second. Styles: **`styles.css`**. Shared images: **`assets/`**.

## Use from code

```js
const { generatePdf } = require("./generatePdf");

await generatePdf(dataObject, "output/My Guest.pdf");
```

Build `dataObject` in the same shape as `csvRowToData` in `generatePdf.js` (or read rows from CSV with `loadCsvRows` / `csvRowToData`).
