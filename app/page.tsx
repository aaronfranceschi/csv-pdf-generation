"use client";

import { useRef, useState } from "react";

type GenerateResponse = { ok: boolean; files?: string[]; error?: string };

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState("");
  const [statusErr, setStatusErr] = useState(false);
  const [busy, setBusy] = useState(false);
  /** PDFs from the last successful run only (not leftover files on disk). */
  const [files, setFiles] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setOkStatus = (msg: string, err = false) => {
    setStatus(msg);
    setStatusErr(err);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOkStatus("");
    setBusy(true);
    setOkStatus("Generating… this can take a minute.");
    try {
      const body = new FormData();
      if (file) body.append("csv", file);
      const r = await fetch("/api/generate", { method: "POST", body });
      const data: GenerateResponse = await r.json();
      if (!r.ok || !data.ok) throw new Error(data.error || r.statusText);
      setOkStatus(
        `Done — ${data.files?.length ?? 0} PDF(s) ready to download.`,
      );
      setFiles(data.files ?? []);
    } catch (err) {
      setOkStatus(String((err as Error)?.message ?? err), true);
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[920px] flex-col gap-7 px-5 py-10 pb-12">
      <header className="flex items-start justify-between">
        <div className="flex gap-4">
          <span
            className="h-11 w-11 shrink-0 rounded-xl bg-brand-mark shadow-[0_8px_28px_rgba(91,140,255,0.25)]"
            aria-hidden
          />
          <div>
            <h1 className="mb-1 text-[1.65rem] font-bold tracking-tight text-ink-text">
              Interview PDFs
            </h1>
            <p className="max-w-[42ch] text-[0.95rem] text-ink-muted">
              Turn your interview CSV export into print-ready PDFs—cover,
              article, and bio in one file.
            </p>
          </div>
        </div>
      </header>

      <main className="grid gap-5 md:grid-cols-2 md:items-start">
        <section
          className="rounded-xl border border-ink-border bg-ink-surface p-[1.35rem] shadow-card"
          aria-labelledby="gen-title"
        >
          <h2
            id="gen-title"
            className="mb-2.5 text-[1.05rem] font-semibold text-ink-text"
          >
            Generate
          </h2>
          <p className="mb-4 text-[0.9rem] leading-relaxed text-ink-muted">
            Upload a CSV in the expected column layout, or generate without a
            file to use the default dataset.
          </p>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <label
              htmlFor="csv-input"
              className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-ink-border bg-black/20 px-4 py-4 transition-colors hover:border-accent-dim hover:bg-[rgba(91,140,255,0.06)] ${
                drag ? "border-accent-dim bg-[rgba(91,140,255,0.06)]" : ""
              }`}
              onDragEnter={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDrag(false);
              }}
              onDrop={onDrop}
            >
              <input
                id="csv-input"
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {!file ? (
                <span className="text-center text-[0.92rem] text-ink-muted">
                  Drop a CSV here, or click to choose
                </span>
              ) : (
                <span className="break-all text-center text-[0.9rem] font-medium text-accent">
                  {file.name}
                </span>
              )}
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={busy}
                className="rounded-[9px] border border-white/10 bg-btn-primary px-4 py-2 text-[0.92rem] font-semibold text-[#0a0c10] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Generate PDFs
              </button>
              {file ? (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="rounded-[9px] border border-ink-border bg-transparent px-4 py-2 text-[0.92rem] font-semibold text-ink-muted transition hover:border-ink-muted hover:text-ink-text"
                >
                  Clear file
                </button>
              ) : null}
            </div>
          </form>

          <p
            className={`mt-2 min-h-[1.25rem] text-[0.88rem] ${statusErr ? "text-[#f07178]" : "text-ink-muted"}`}
            role="status"
            aria-live="polite"
          >
            {status}
          </p>
        </section>

        <section
          className="rounded-xl border border-ink-border bg-ink-surface p-[1.35rem] shadow-card"
          aria-labelledby="out-title"
        >
          <h2
            id="out-title"
            className="mb-3 text-[1.05rem] font-semibold text-ink-text"
          >
            Output
          </h2>

          <ul className="flex flex-col gap-[0.45rem]">
            {files.map((name) => (
              <li
                key={name}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.04] bg-black/20 px-2.5 py-2"
              >
                <span className="min-w-0 truncate text-[0.88rem] text-ink-text">
                  {name}
                </span>
                <a
                  href={`/api/download/${encodeURIComponent(name)}`}
                  download={name}
                  className="shrink-0 text-[0.88rem] font-medium text-accent underline-offset-2 hover:underline"
                >
                  Download
                </a>
              </li>
            ))}
          </ul>

          {files.length === 0 ? (
            <p className="mt-0 text-[0.88rem] text-ink-muted">
              Nothing yet. After you run Generate, one PDF per CSV row appears
              here.
            </p>
          ) : null}
        </section>
      </main>
    </div>
  );
}
