import { NextResponse } from "next/server";
import { listPdfs } from "@/lib/list-pdfs";

export const runtime = "nodejs";

export async function GET() {
  try {
    const files = listPdfs();
    return NextResponse.json({ ok: true, files });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: String((e as Error)?.message ?? e) },
      { status: 500 },
    );
  }
}
