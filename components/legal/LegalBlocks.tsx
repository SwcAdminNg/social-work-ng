import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { LegalBlock } from "@/lib/legal/types";

const linkClass =
  "font-semibold text-[#2D6A4F] dark:text-[#52b788] underline underline-offset-4 hover:no-underline";

/** Text with its [label](href) links and email addresses made clickable. */
export function LegalInline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g);
  return parts.map((part, i): ReactNode => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link key={i} href={link[2]} className={linkClass}>
          {link[1]}
        </Link>
      );
    }
    if (i % 2 === 1) {
      return (
        <a key={i} href={`mailto:${part}`} className={`${linkClass} [overflow-wrap:anywhere]`}>
          {part}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** The paragraphs, lists and tables of a legal document. */
export function LegalBlocks({ blocks }: { blocks: LegalBlock[] }) {
  return blocks.map((block, i) => {
    if (typeof block === "string") {
      return (
        <p key={i} className="m-0">
          <LegalInline text={block} />
        </p>
      );
    }
    if ("list" in block) {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          key={i}
          className={`m-0 flex flex-col gap-2.5 pl-5 marker:text-[#2D6A4F] dark:marker:text-[#52b788] ${block.ordered ? "list-decimal" : "list-disc"}`}
        >
          {block.list.map((item) => (
            <li key={item} className="pl-1">
              <LegalInline text={item} />
            </li>
          ))}
        </List>
      );
    }
    const { head, rows } = block.table;
    return (
      // Scrolls sideways on narrow screens, so it has to take keyboard focus.
      <div
        key={i}
        role="region"
        aria-label={head ? head.join(", ") : "Details"}
        tabIndex={0}
        className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800"
      >
        <table
          className={`w-full border-collapse text-left text-[0.92rem] leading-relaxed ${head && head.length > 2 ? "min-w-[600px]" : ""}`}
        >
          {head && (
            <thead className="bg-gray-50 dark:bg-[#0a0a0a] text-gray-900 dark:text-white">
              <tr>
                {head.map((cell) => (
                  <th key={cell} scope="col" className="px-4 py-3 font-semibold">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-gray-200 dark:border-gray-800">
                {row.map((cell, c) =>
                  c === 0 ? (
                    <th key={c} scope="row" className="w-[34%] px-4 py-3 align-top font-semibold text-gray-900 dark:text-white">
                      {cell}
                    </th>
                  ) : (
                    <td key={c} className="px-4 py-3 align-top">
                      <LegalInline text={cell} />
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  });
}
