import DeleteWineButton from "@/app/admin/components/delete-wine-button";
import { deleteInquiryAction, setInquiryStatusAction } from "@/app/admin/poptavky/actions";
import { exportHref } from "@/app/lib/export";
import { listInquiries, type StoredInquiry } from "@/app/lib/inquiries";

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Prague",
});

function TextBlock({ label, text }: { label: string; text: string }) {
    if (!text) return null;
    return (
        <div>
            <p className="font-sans text-xs text-black/50">{label}</p>
            <p className="mt-1 whitespace-pre-line font-sans text-sm text-black/80">{text}</p>
        </div>
    );
}

function InquiryCard({ inquiry }: { inquiry: StoredInquiry }) {
    const isNew = inquiry.status === "new";
    const total = inquiry.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <article
            className={`rounded-2xl border bg-white p-5 md:p-6 ${isNew ? "border-[#632734]/40" : "border-black/10 opacity-70"}`}
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-xl text-black">{inquiry.name}</h2>
                        <span
                            className={`rounded-full px-2.5 py-0.5 font-sans text-xs ${
                                isNew ? "bg-[#632734] text-white" : "bg-black/5 text-black/60"
                            }`}
                        >
                            {isNew ? "Nová" : "Vyřízená"}
                        </span>
                        {inquiry.emailFailed ? (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-sans text-xs text-amber-900">
                                E-mail se nepodařilo odeslat
                            </span>
                        ) : null}
                    </div>
                    <p className="mt-1 font-sans text-sm text-black/50">
                        {dateFormat.format(new Date(inquiry.createdAt))}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    <form action={setInquiryStatusAction.bind(null, inquiry.id, isNew ? "done" : "new")}>
                        <button
                            type="submit"
                            className="font-sans text-sm text-black underline-offset-2 hover:underline"
                        >
                            {isNew ? "Označit jako vyřízenou" : "Vrátit mezi nové"}
                        </button>
                    </form>
                    <DeleteWineButton
                        wineName={`poptávku od ${inquiry.name}`}
                        action={deleteInquiryAction.bind(null, inquiry.id)}
                    />
                </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-sans text-sm">
                <a href={`mailto:${inquiry.email}`} className="text-black underline-offset-2 hover:underline">
                    {inquiry.email}
                </a>
                {inquiry.phone ? (
                    <a href={`tel:${inquiry.phone}`} className="text-black underline-offset-2 hover:underline">
                        {inquiry.phone}
                    </a>
                ) : null}
                {inquiry.winery ? <span className="text-black/60">Vinařství: {inquiry.winery}</span> : null}
            </div>

            {inquiry.items.length > 0 ? (
                <ul className="mt-4 divide-y divide-black/5 border-y border-black/5">
                    {inquiry.items.map((item, index) => (
                        <li key={index} className="flex justify-between gap-4 py-2 font-sans text-sm">
                            <span className="text-black/80">{item.label}</span>
                            <span className="shrink-0 tabular-nums text-black">{item.quantity} ks</span>
                        </li>
                    ))}
                    <li className="flex justify-between gap-4 py-2 font-sans text-sm text-black/50">
                        <span>Celkem</span>
                        <span className="tabular-nums">{total} ks</span>
                    </li>
                </ul>
            ) : null}

            <div className="mt-4 space-y-3">
                <TextBlock label="S čím poradit" text={inquiry.adviceNote} />
                <TextBlock label="Poznámka" text={inquiry.note} />
            </div>
        </article>
    );
}

export default async function AdminInquiriesPage() {
    const inquiries = await listInquiries();
    const newCount = inquiries.filter((inquiry) => inquiry.status === "new").length;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl text-black md:text-4xl">Poptávky</h1>
                    <p className="mt-2 font-sans text-black/60">
                        {inquiries.length === 0
                            ? "Zatím žádné poptávky."
                            : `${inquiries.length} celkem, ${newCount} nevyřízených.`}
                    </p>
                </div>
                {inquiries.length > 0 ? (
                    <a
                        href={exportHref("poptavky")}
                        download
                        className="inline-flex items-center justify-center rounded-2xl border border-black/15 px-8 py-3.5 font-sans text-sm text-black transition-colors hover:bg-black/5"
                    >
                        Exportovat JSON
                    </a>
                ) : null}
            </div>

            <div className="mt-8 space-y-4">
                {inquiries.map((inquiry) => (
                    <InquiryCard key={inquiry.id} inquiry={inquiry} />
                ))}
            </div>
        </div>
    );
}
