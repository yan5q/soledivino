import { NextResponse } from "next/server";
import { ALL_EXPORT_KEY, isExportKey, loadExport } from "@/app/lib/export";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
    const { key } = await params;

    if (key !== ALL_EXPORT_KEY && !isExportKey(key)) {
        return NextResponse.json({ error: "Neznámý export." }, { status: 404 });
    }

    const data = await loadExport(key);
    const date = new Date().toISOString().slice(0, 10);
    const filename = `soledivino-${key}-${date}.json`;

    return new NextResponse(JSON.stringify(data, null, 2), {
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": "no-store",
        },
    });
}
