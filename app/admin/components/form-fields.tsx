export const inputClassName =
    "w-full rounded-xl border border-black/15 px-4 py-3 font-sans text-black outline-none focus:border-black/40";

export function Field({
    label,
    children,
    required,
    hint,
}: {
    label: string;
    children: React.ReactNode;
    required?: boolean;
    hint?: string;
}) {
    return (
        <div>
            <label className="mb-1.5 block font-sans text-sm text-black/70">
                {label}
                {required ? " *" : ""}
            </label>
            {children}
            {hint ? <p className="mt-1.5 font-sans text-xs text-black/45">{hint}</p> : null}
        </div>
    );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <fieldset className="space-y-5 border-t border-black/10 pt-8">
            <legend className="font-serif text-xl text-black">{title}</legend>
            {children}
        </fieldset>
    );
}

export function FormStatus({ error, success }: { error?: string; success?: string }) {
    return (
        <>
            {error ? (
                <p className="rounded-xl bg-red-50 px-4 py-3 font-sans text-sm text-red-700">{error}</p>
            ) : null}
            {success ? (
                <p className="rounded-xl bg-green-50 px-4 py-3 font-sans text-sm text-green-800">{success}</p>
            ) : null}
        </>
    );
}

/** Join a list for a comma-separated text input. */
export function listValue(list?: string[]): string {
    return (list ?? []).join(", ");
}
