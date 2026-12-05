import type { ReactNode } from "react";
import { FaqList } from "@/components/faq-data";
import { ContentSections, RichText } from "@/components/content/content-sections";
import { LearningShell } from "@/components/content/learning-shell";
import type { GuideContent } from "@/content/types";

/**
 * A long-form page built from src/content (the same data the build plugin turns
 * into the page's static HTML, so the two always say the same thing).
 */
export function GuidePage({
  guide,
  id,
  top,
  after,
  playProduct,
}: {
  guide: GuideContent;
  /** Used for the FAQ's id. */
  id: string;
  /** Shown straight after the intro, e.g. a download button. */
  top?: ReactNode;
  /** Extra content after a given section id. */
  after?: Record<string, ReactNode>;
  playProduct?: "sureballs" | "590";
}) {
  return (
    <LearningShell title={guide.title} subtitle={guide.subtitle} playProduct={playProduct}>
      <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
        <RichText text={guide.intro} />
      </p>

      {top}

      {guide.toc && (
        <nav aria-label="On this page" className="rounded-3xl bg-white border border-slate-100 shadow-sm p-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">On this page</h2>
          <ol className="grid gap-2 sm:grid-cols-2 text-sm">
            {guide.sections.map((section, i) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="flex gap-2 text-[#0185B6] hover:text-[#0A4B7F] hover:underline">
                  <span className="text-slate-400">{i + 1}.</span>
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <ContentSections sections={guide.sections} after={after} />

      {guide.faq && (
        <section aria-labelledby={`${id}-faq`} className="space-y-5">
          <h2 id={`${id}-faq`} className="text-xl sm:text-2xl font-bold text-[#0A4B7F]">
            Frequently asked questions
          </h2>
          <FaqList items={guide.faq} name={`${id}-faq`} />
        </section>
      )}

      {guide.disclaimer && <p className="text-xs text-slate-400 leading-relaxed">{guide.disclaimer}</p>}
    </LearningShell>
  );
}
