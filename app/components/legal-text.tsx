import type { ReactNode } from "react";

const URL_PATTERN = /(https?:\/\/[^\s)]+|www\.[^\s)]+)/g;

function linkify(text: string): ReactNode[] {
    return text.split(URL_PATTERN).map((part, index) => {
        if (index % 2 === 1) {
            const href = part.startsWith("http") ? part : `https://${part}`;
            return (
                <a key={index} href={href} className="underline underline-offset-4" rel="noopener noreferrer" target="_blank">
                    {part}
                </a>
            );
        }
        return part;
    });
}

/** Minimal text format: blank line = paragraph, "## " / "### " = headings, "- " = list item. */
export default function LegalText({ body }: { body: string }) {
    const blocks = body.replace(/\r\n/g, "\n").split(/\n{2,}/);

    return (
        <div className="space-y-5 font-sans text-base leading-relaxed text-[#1D1D1D]/85 md:text-lg">
            {blocks.map((block, index) => {
                const lines = block.split("\n").filter((line) => line.trim());
                if (lines.length === 0) return null;

                const nodes: ReactNode[] = [];
                let list: string[] = [];
                let paragraph: string[] = [];

                const flushList = () => {
                    if (list.length === 0) return;
                    nodes.push(
                        <ul key={`ul-${nodes.length}`} className="list-disc space-y-1.5 pl-6">
                            {list.map((item, itemIndex) => (
                                <li key={itemIndex}>{linkify(item)}</li>
                            ))}
                        </ul>,
                    );
                    list = [];
                };
                const flushParagraph = () => {
                    if (paragraph.length === 0) return;
                    nodes.push(<p key={`p-${nodes.length}`}>{linkify(paragraph.join(" "))}</p>);
                    paragraph = [];
                };

                for (const raw of lines) {
                    const line = raw.trim();
                    if (line.startsWith("### ")) {
                        flushList();
                        flushParagraph();
                        nodes.push(
                            <h3 key={`h3-${nodes.length}`} className="pt-2 font-serif text-xl text-[#1D1D1D]">
                                {line.slice(4)}
                            </h3>,
                        );
                    } else if (line.startsWith("## ")) {
                        flushList();
                        flushParagraph();
                        nodes.push(
                            <h2 key={`h2-${nodes.length}`} className="pt-4 font-serif text-2xl text-[#1D1D1D] md:text-3xl">
                                {line.slice(3)}
                            </h2>,
                        );
                    } else if (/^[-*•] /.test(line)) {
                        flushParagraph();
                        list.push(line.slice(2));
                    } else {
                        flushList();
                        paragraph.push(line);
                    }
                }
                flushList();
                flushParagraph();

                return <div key={index} className="space-y-3">{nodes}</div>;
            })}
        </div>
    );
}
