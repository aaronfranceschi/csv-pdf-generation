/** CSV → template.html → merged PDFs | `node generatePdf.js` [csv] | `generatePdf(data, outPath)` */
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { parse } = require("csv-parse/sync");
const { chromium } = require("playwright");
const { PDFDocument } = require("pdf-lib");

const $ = (...a) => path.join(__dirname, ...a);
const FILES = {
  template: $("template.html"),
  defaultCsv: $("sample-data.csv"),
  outputDir: $("output"),
  coverPdf: $("output-cover.pdf"),
  contentPdf: $("output-content.pdf"),
  footerLogo: $("assets", "cio-mastermind-logo.svg"),
  renderedCover: $("rendered-cover.html"),
  renderedContent: $("rendered-content.html"),
};
const SPLIT = /<!--\s*pdf:template:content\s*-->/;

const QL = "\u201C";
const QR = "\u201D";
/** Strip CSV wrapping so we do not duplicate marks; real “ ” come from CSS .quoted-print */
const OUTER_QUOTE_PAIRS = [
  ['"', '"'],
  [QL, QR],
];

/** Safe inside HTML text nodes (pull quotes are plain text). */
function escapeHtmlText(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Inner text only (outer CSV quotes stripped). Quotation marks render via `.quoted-print` in CSS. */
function formatPullQuote(raw) {
  let t = String(raw ?? "").trim();
  if (!t) return "";
  for (const [open, close] of OUTER_QUOTE_PAIRS) {
    if (t.startsWith(open) && t.endsWith(close) && t.length >= open.length + close.length) {
      t = t.slice(open.length, -close.length).trim();
      break;
    }
  }
  if (t.startsWith(QL) && t.endsWith(QR)) t = t.slice(1, -1).trim();
  return escapeHtmlText(t);
}

function injectSecondaryPullQuote(html, quote) {
  const block = formatPullQuote(quote);
  if (!block) return String(html ?? "");
  const h = String(html ?? "");
  const injected = `<div class="pull-quote"><span class="quoted-print">${block}</span></div>`;
  const re = /<h2\b[^>]*>/gi;
  let m;
  let last = -1;
  while ((m = re.exec(h)) !== null) last = m.index;
  return last === -1 ? h + injected : h.slice(0, last) + injected + h.slice(last);
}

const PDF_OPTS = {
  width: "612px",
  height: "792px",
  printBackground: true,
  margin: { top: "0px", right: "0px", bottom: "0px", left: "0px" },
  preferCSSPageSize: true,
};

function uniqueTitleHeaders(header) {
  let n = 0;
  return header.map((h) => {
    if (h !== "Title") return h;
    n += 1;
    return n === 1 ? "Article Title" : "Job Title";
  });
}

function loadCsvRows(csvPath) {
  const buf = fs.readFileSync(csvPath, "utf8");
  return parse(buf, {
    columns: uniqueTitleHeaders,
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true,
  });
}

function csvRowToData(row) {
  const cell = (k) => String(row[k] ?? "").trim();
  const afterTitle = cell("After Quote Title");
  const afterBody = cell("After Quote Body");
  return {
    name: cell("Interview Guest"),
    title: cell("Job Title"),
    company: cell("Company"),
    summary: cell("Article Summary"),
    headshot_image_url: cell("Main Image"),
    feature_quote: formatPullQuote(row["Pull Quote Primary"]),
    after_quote_article_title: afterTitle,
    after_quote_article_body: afterBody,
    include_after_quote_article: Boolean(afterTitle || afterBody),
    bio: cell("Bio"),
    articles: [
      {
        article_title: cell("Article Title"),
        article_body: injectSecondaryPullQuote(cell("Post Body"), row["Pull Quote Secondary"]),
      },
    ],
  };
}

function safePdfBasename(name) {
  let s = String(name ?? "").trim();
  if (!s) return "Untitled";
  s = s.replace(/[<>:"/\\|?*\x00-\x1f]+/g, "").replace(/\s+/g, " ");
  s = s.replace(/^\.+|\.+$/g, "").trim();
  return s || "Untitled";
}

function uniqueNameForPdf(name, seen) {
  const base = safePdfBasename(name);
  const key = base.toLowerCase();
  const n = (seen.get(key) ?? 0) + 1;
  seen.set(key, n);
  return n === 1 ? base : `${base} ${n}`;
}

function replaceVars(html, data) {
  return Object.entries(data).reduce((acc, [k, v]) => {
    if (Array.isArray(v)) return acc;
    return acc.replace(new RegExp(`{{\\s*${k}\\s*}}`, "g"), () => String(v ?? ""));
  }, html);
}

function fillTemplate(html, data) {
  const withSections = html.replace(/{{#(\w+)}}([\s\S]*?){{\/\1}}/g, (_, key, block) => {
    const v = data[key];
    if (Array.isArray(v)) return v.map((row) => replaceVars(block, row)).join("");
    return v ? replaceVars(block, data) : "";
  });
  return replaceVars(withSections, data);
}

function writeRenderedHtml(data) {
  const parts = fs.readFileSync(FILES.template, "utf8").split(SPLIT);
  if (parts.length !== 2) throw new Error("template.html: missing <!-- pdf:template:content -->");
  const [cover, content] = parts.map((x) => x.trim());
  fs.writeFileSync(FILES.renderedCover, fillTemplate(cover, data), "utf8");
  fs.writeFileSync(FILES.renderedContent, fillTemplate(content, data), "utf8");
}

function footerOpts() {
  const b64 = fs.readFileSync(FILES.footerLogo).toString("base64");
  const src = `data:image/svg+xml;base64,${b64}`;
  return {
    displayHeaderFooter: true,
    headerTemplate: `<div style="height:0;margin:0;padding:0;font-size:0;line-height:0;overflow:hidden">&nbsp;</div>`,
    footerTemplate: `<div style="width:100%;display:flex;justify-content:center;align-items:center;padding:4px 0 8px;font-size:1px;"><img src="${src}" alt="" width="53" height="27" style="display:block"/></div>`,
  };
}

async function htmlToPdf(browser, fileUrl, outPdf, extra = {}) {
  const page = await browser.newPage({ viewport: { width: 612, height: 792 } });
  try {
    await page.goto(pathToFileURL(fileUrl).href, { waitUntil: "networkidle" });
    await page.emulateMedia({ media: "print" });
    await page.pdf({ path: outPdf, ...PDF_OPTS, ...extra });
  } finally {
    await page.close();
  }
}

async function mergePdfs(paths, out) {
  const merged = await PDFDocument.create();
  for (const p of paths) {
    const doc = await PDFDocument.load(fs.readFileSync(p));
    (await merged.copyPages(doc, doc.getPageIndices())).forEach((pg) => merged.addPage(pg));
  }
  fs.writeFileSync(out, await merged.save());
}

function unlinkQuiet(p) {
  try {
    fs.unlinkSync(p);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}

async function generatePdf(data, outputPath) {
  if (!outputPath || typeof outputPath !== "string") {
    throw new TypeError("generatePdf(data, outputPath): outputPath is required");
  }
  const out = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  writeRenderedHtml(data);

  const browser = await chromium.launch({ headless: true });
  try {
    await htmlToPdf(browser, FILES.renderedCover, FILES.coverPdf);
    await htmlToPdf(browser, FILES.renderedContent, FILES.contentPdf, footerOpts());
    await mergePdfs([FILES.coverPdf, FILES.contentPdf], out);
  } finally {
    await browser.close();
  }
  [FILES.coverPdf, FILES.contentPdf, FILES.renderedCover, FILES.renderedContent].forEach(unlinkQuiet);
  console.log(`PDF: ${out}`);
}

async function generateAllFromCsv(csvPath = FILES.defaultCsv) {
  const resolved = path.resolve(csvPath);
  if (!fs.existsSync(resolved)) throw new Error(`CSV not found: ${resolved}`);
  const rows = loadCsvRows(resolved);
  if (!rows.length) throw new Error(`No data rows in ${resolved}`);

  fs.mkdirSync(FILES.outputDir, { recursive: true });
  const seen = new Map();
  for (const row of rows) {
    const guest = String(row["Interview Guest"] ?? "").trim();
    const pdfName = `${uniqueNameForPdf(guest, seen)}.pdf`;
    await generatePdf(csvRowToData(row), path.join(FILES.outputDir, pdfName));
  }
}

module.exports = {
  FILES,
  loadCsvRows,
  csvRowToData,
  formatPullQuote,
  injectSecondaryPullQuote,
  injectSecondaryPullQuoteBeforeLastH2: injectSecondaryPullQuote,
  safePdfBasename,
  uniqueNameForPdf,
  mergePdfs,
  generatePdf,
  generateAllFromCsv,
};

if (require.main === module) {
  generateAllFromCsv(process.argv[2] || FILES.defaultCsv).catch((e) => {
    console.error("Failed to generate PDF:", e);
    process.exitCode = 1;
  });
}
