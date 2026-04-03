import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { OUTPUT_DIR } from "@/lib/paths";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> },
) {
  const { name: raw } = await context.params;
  const name = path.basename(decodeURIComponent(raw ?? ""));
  if (!name || name.includes("..") || !/\.pdf$/i.test(name)) {
    return new NextResponse("Invalid filename.", { status: 400 });
  }
  const fp = path.join(OUTPUT_DIR, name);
  if (!fs.existsSync(fp) || !fs.statSync(fp).isFile()) {
    return new NextResponse("Not found.", { status: 404 });
  }
  const buf = fs.readFileSync(fp);
  const safe = name.replace(/[\r\n"]/g, "_");
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safe}"`,
    },
  });
}
