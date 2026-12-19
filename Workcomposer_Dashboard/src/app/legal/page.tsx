import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, FileText } from "lucide-react";
import LegalPageShell from "./LegalPageShell";
import { LEGAL_DOCUMENTS, LEGAL_EFFECTIVE_DATE } from "./legalData";

export const metadata: Metadata = {
  title: "Legal Center — WorkComposer",
  description:
    "Official WorkComposer legal documents including Terms and Conditions, Privacy Policy, Cookie Policy, and Data Processing & Acceptable Use Agreements.",
};

export default function LegalIndexPage() {
  return (
    <LegalPageShell
      activeSlug="index"
      title="Legal Center"
      subtitle="Review the policies, terms, cookie disclosures, and workspace agreements that govern the WorkComposer platform."
      lastUpdated={LEGAL_EFFECTIVE_DATE}
    >
      <div className="grid sm:grid-cols-2 gap-5">
        {LEGAL_DOCUMENTS.map((doc) => (
          <Link
            key={doc.slug}
            href={doc.href}
            className="group flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/50 p-6 transition-all hover:border-indigo-500/50 hover:bg-slate-900/80"
          >
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-950/50 text-indigo-400">
                <FileText className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors">
                {doc.title}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                {doc.summary}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Updated {doc.lastUpdated}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-indigo-400 group-hover:text-indigo-300">
                Read document
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </LegalPageShell>
  );
}
