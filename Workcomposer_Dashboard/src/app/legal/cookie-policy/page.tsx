import type { Metadata } from "next";
import LegalPageShell from "../LegalPageShell";
import { getLegalDocument } from "../legalData";

const doc = getLegalDocument("cookie-policy");

export const metadata: Metadata = {
  title: `${doc.title} — WorkComposer`,
  description: doc.summary,
};

export default function CookiePolicyPage() {
  return (
    <LegalPageShell
      activeSlug={doc.slug}
      title={doc.title}
      subtitle={doc.summary}
      lastUpdated={doc.lastUpdated}
    >
      <div className="space-y-8">
        {doc.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 space-y-3 scroll-mt-24"
          >
            <h2 className="text-xl font-semibold text-white">
              {section.heading}
            </h2>
            {section.paragraphs?.map((text, idx) => (
              <p
                key={idx}
                className="text-sm sm:text-[15px] leading-relaxed text-slate-300"
              >
                {text}
              </p>
            ))}
            {section.bullets && (
              <ul className="list-disc pl-5 space-y-2 text-sm sm:text-[15px] leading-relaxed text-slate-300">
                {section.bullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </LegalPageShell>
  );
}
