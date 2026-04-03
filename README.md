# HTML/CSS Template -> PDF

Renders `template.html` with data from `sample-data.json`, prints two Letter-sized PDFs with headless Chromium, merges them into **`output.pdf`**.

## Setup

```bash
npm install
npx playwright install chromium
```

## Build

```bash
npm run build
```

Same as `node generatePdf.js`. The final file is **`output.pdf`** in the project root. Temporary HTML and intermediate PDFs are removed after a successful run.

## Customize content

Edit **`sample-data.json`**:

- Top-level fields map to placeholders like `{{name}}`, `{{feature_quote}}`, `{{bio}}`, etc.
- **`articles`** is an array; each item becomes one `<article>` with `article_title`, `article_body` (HTML string), and optional `secondary_pull_quote`. Empty pull quotes are omitted automatically.

## Template

**`template.html`** contains **two** HTML documents in one file, separated by:

```html
<!-- pdf:template:content -->
```

The first part is the cover and feature-quote pages; the second is articles plus the bio page. Styles live in **`styles.css`**; assets under **`assets/`**.

## Use from code

```js
const { generatePdf } = require("./generatePdf");
const myData = require("./sample-data.json"); // or build your own object

generatePdf(myData).catch(console.error);
```
