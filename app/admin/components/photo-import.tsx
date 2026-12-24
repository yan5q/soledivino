"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/app/components/button";
import { PHOTO_KIND_LABELS, photoTargetFromFilename, type PhotoTarget } from "@/app/lib/photo-names";
import { applyPhotosAction, type UploadedPhoto } from "../fotky/actions";

export type PhotoSlot = PhotoTarget & { name: string; hasPhoto: boolean };

type Item = { file: File; slot: PhotoSlot };

const PARALLEL_UPLOADS = 4;
/** Vercel rejects request bodies over 4.5 MB. */
const MAX_BYTES = 4_400_000;

const slotKey = (target: PhotoTarget) => `${target.kind}/${target.slug}`;

async function upload(file: File): Promise<string> {
    const body = new FormData();
    // Explicit name: for files picked with their folder, browsers would send "import/vino--….png".
    body.append("file", file, file.name);
    const response = await fetch("/api/admin/upload", { method: "POST", body });
    const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!response.ok || !data.url) throw new Error(data.error ?? `Nahrání se nezdařilo (${response.status}).`);
    return data.url;
}

export default function PhotoImport({ slots }: { slots: PhotoSlot[] }) {
    const router = useRouter();
    const [files, setFiles] = useState<File[]>([]);
    const [overwrite, setOverwrite] = useState(false);
    const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
    const [failed, setFailed] = useState<string[]>([]);
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

    const { items, unknown, tooBig } = useMemo(() => {
        const bySlot = new Map(slots.map((slot) => [slotKey(slot), slot]));
        const result = { items: [] as Item[], unknown: [] as string[], tooBig: [] as string[] };
        for (const file of files) {
            if (file.name.startsWith(".")) continue;
            const target = photoTargetFromFilename(file.name);
            const slot = target && bySlot.get(slotKey(target));
            if (!slot) result.unknown.push(file.name);
            else if (file.size > MAX_BYTES) result.tooBig.push(file.name);
            else result.items.push({ file, slot });
        }
        return result;
    }, [files, slots]);

    const occupied = items.filter((item) => item.slot.hasPhoto).length;
    const queue = overwrite ? items : items.filter((item) => !item.slot.hasPhoto);
    const running = progress !== null;

    const choose = (list: FileList | null) => {
        setFiles(Array.from(list ?? []));
        setMessage(null);
        setFailed([]);
    };

    const run = async () => {
        const pending = [...queue];
        const uploaded: UploadedPhoto[] = [];
        const errors: string[] = [];
        setMessage(null);
        setFailed([]);
        setProgress({ done: 0, total: queue.length });

        const worker = async () => {
            for (let item = pending.shift(); item; item = pending.shift()) {
                try {
                    const url = await upload(item.file);
                    uploaded.push({ kind: item.slot.kind, slug: item.slot.slug, url });
                } catch (error) {
                    errors.push(`${item.file.name}: ${error instanceof Error ? error.message : "chyba"}`);
                }
                setProgress((current) => current && { ...current, done: current.done + 1 });
            }
        };

        try {
            await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));
            // One write at the end: parallel writes would overwrite each other's changes.
            const result = uploaded.length ? await applyPhotosAction(uploaded) : { applied: 0 };
            setMessage(
                result.error
                    ? { ok: false, text: result.error }
                    : { ok: errors.length === 0, text: `Uloženo fotek: ${result.applied}.` },
            );
            router.refresh();
        } catch {
            setMessage({ ok: false, text: "Uložení se nezdařilo. Zkuste import spustit znovu." });
        } finally {
            setFailed(errors);
            setProgress(null);
        }
    };

    const problems = [
        { title: "Soubor neodpovídá žádnému vínu ani vinařství", names: unknown },
        { title: "Soubor je větší než 4,4 MB", names: tooBig },
        { title: "Nenahráno", names: failed },
    ].filter((group) => group.names.length > 0);

    return (
        <div className="max-w-3xl space-y-6">
            <input
                type="file"
                multiple
                disabled={running}
                aria-label="Složka s fotkami"
                // Not in React's types: lets the user pick a whole folder.
                {...{ webkitdirectory: "" }}
                onChange={(event) => choose(event.target.files)}
                className="w-full rounded-xl border border-black/15 bg-white px-4 py-3 font-sans text-black"
            />

            {files.length > 0 ? (
                <div className="space-y-4 rounded-2xl border border-black/10 bg-white p-5 font-sans text-sm text-black/70 md:p-6">
                    <ul className="space-y-1">
                        {(Object.keys(PHOTO_KIND_LABELS) as PhotoTarget["kind"][]).map((kind) => (
                            <li key={kind}>
                                {PHOTO_KIND_LABELS[kind]}: {items.filter((item) => item.slot.kind === kind).length} z{" "}
                                {slots.filter((slot) => slot.kind === kind).length}
                            </li>
                        ))}
                    </ul>
                    {occupied > 0 ? (
                        <label className="flex items-center gap-2 text-black">
                            <input
                                type="checkbox"
                                checked={overwrite}
                                disabled={running}
                                onChange={(event) => setOverwrite(event.target.checked)}
                            />
                            Přepsat i fotky, které už na webu jsou ({occupied})
                        </label>
                    ) : null}
                    {problems.map((group) => (
                        <details key={group.title} className="text-red-700">
                            <summary className="cursor-pointer">
                                {group.title} ({group.names.length})
                            </summary>
                            <ul className="mt-2 space-y-1 break-all">
                                {group.names.map((name) => (
                                    <li key={name}>{name}</li>
                                ))}
                            </ul>
                        </details>
                    ))}
                </div>
            ) : null}

            {message ? (
                <p
                    role="status"
                    className={`rounded-xl px-4 py-3 font-sans text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}
                >
                    {message.text}
                </p>
            ) : null}

            <Button type="button" onClick={run} disabled={running || queue.length === 0} className="w-full sm:w-auto">
                {progress ? `Nahrávám ${progress.done} / ${progress.total}…` : `Nahrát fotky (${queue.length})`}
            </Button>
        </div>
    );
}
