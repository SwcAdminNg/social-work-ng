import type { ReactNode } from "react";
import type { LegalDoc } from "@/lib/legal/types";
import { LegalBlocks } from "./LegalBlocks";

const card =
  "bg-white dark:bg-[#141414] border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 md:p-10 shadow-sm scroll-mt-32";
const tocLink =
  "block px-3 py-2 rounded-xl text-sm hover:bg-[#2D6A4F]/10 hover:text-[#2D6A4F] dark:hover:text-[#52b788] transition-colors";
const tocSection = `${tocLink} font-medium text-gray-600 dark:text-gray-400`;
const body = "flex flex-col gap-4 text-gray-700 dark:text-gray-300 leading-relaxed";

/**
 * A legal document: one card per part with its numbered sections, beside a
 * sticky table of contents on wide screens. `extra` holds anything published
 * on the same page but outside the document.
 */
export function LegalDocument({
  doc,
  extra,
}: {
  doc: LegalDoc;
  extra?: { id: string; title: string; children: ReactNode };
}) {
  const single = doc.parts.length === 1;
  return (
    <section className="py-16 md:py-24 px-4 sm:px-6 bg-gray-50 dark:bg-[#060f0a]">
      <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-12 lg:gap-16">
        <aside className="lg:w-1/4 hidden lg:block">
          <nav
            aria-label="Table of contents"
            className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#8aa39a_transparent] bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-3xl p-6 shadow-sm"
          >
            <p className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-4">Table of Contents</p>
            {doc.parts.map((part) => (
              <div key={part.id} className="mb-2">
                {!single && (
                  <a href={`#${part.id}`} className={`${tocLink} font-bold text-gray-900 dark:text-white`}>
                    {part.label ? `${part.label}: ${part.title}` : part.title}
                  </a>
                )}
                {/* Schedules are short, so only the main document lists its sections. */}
                {!part.label && (
                  <ul className="list-none m-0 p-0">
                    {part.sections.map((s) => (
                      <li key={s.id}>
                        <a href={`#${s.id}`} className={tocSection}>
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {extra && (
              <a href={`#${extra.id}`} className={tocSection}>
                {extra.title}
              </a>
            )}
          </nav>
        </aside>

        <div className="lg:w-3/4 min-w-0 flex flex-col gap-8">
          {doc.parts.map((part) => (
            <article key={part.id} id={part.id} aria-labelledby={`${part.id}-title`} className={card}>
              {part.label && (
                <p className="text-sm font-bold text-[#2D6A4F] dark:text-[#52b788] mb-1">{part.label}</p>
              )}
              <h2 id={`${part.id}-title`} className="text-2xl font-bold text-gray-900 dark:text-white">
                {part.title}
              </h2>
              {part.intro.length > 0 && (
                <div className={`mt-5 ${body}`}>
                  <LegalBlocks blocks={part.intro} />
                </div>
              )}
              {part.sections.map((s) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="mt-10 scroll-mt-32">
                  <h3 id={`${s.id}-title`} className="text-lg font-bold text-gray-900 dark:text-white">
                    {s.title}
                  </h3>
                  <div className={`mt-3 ${body}`}>
                    <LegalBlocks blocks={s.blocks} />
                  </div>
                </section>
              ))}
            </article>
          ))}
          {extra && (
            <article id={extra.id} aria-labelledby={`${extra.id}-title`} className={card}>
              <h2 id={`${extra.id}-title`} className="text-2xl font-bold text-gray-900 dark:text-white">
                {extra.title}
              </h2>
              <div className={`mt-5 ${body}`}>{extra.children}</div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
