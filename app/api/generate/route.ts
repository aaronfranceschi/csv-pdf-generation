import fs from "fs";
import os from "os";
import path from "path";
import { pathToFileURL } from "url";
import { NextResponse } from "next/server";
import { listPdfs } from "@/lib/list-pdfs";
import { PROJECT_ROOT } from "@/lib/paths";

export const runtime = "nodejs";

async function getGenerateAllFromCsv() {
  const href = pathToFileURL(
    path.join(PROJECT_ROOT, "generatePdf.js"),
  ).href;
  const mod = await import(/* webpackIgnore: true */ href);
  return mod.generateAllFromCsv as (csvPath?: string) => Promise<void>;
}

export async function POST(req: Request) {
  let tmp: string | undefined;
  try {
    const generateAllFromCsv = await getGenerateAllFromCsv();
    const form = await req.formData();
    const uploaded = form.get("csv");
    if (uploaded instanceof File && uploaded.size > 0) {
      const buf = Buffer.from(await uploaded.arrayBuffer());
      tmp = path.join(os.tmpdir(), `csv-${Date.now()}.csv`);
      fs.writeFileSync(tmp, buf);
    }
    const csvPath = tmp ?? path.join(PROJECT_ROOT, "sample-data.csv");
    if (tmp && !fs.existsSync(tmp)) {
      return NextResponse.json(
        { ok: false, error: "Upload missing." },
        { status: 400 },
      );
    }
    await generateAllFromCsv(csvPath);
    const files = listPdfs();
    return NextResponse.json({ ok: true, files });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: String((e as Error)?.message ?? e) },
      { status: 500 },
    );
  } finally {
    if (tmp) {
      try {
        fs.unlinkSync(tmp);
      } catch {
        /* ignore */
      }
    }
  }
}
