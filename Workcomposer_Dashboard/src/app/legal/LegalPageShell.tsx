import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, FileText, Mail, ShieldCheck } from "lucide-react";
import WorkComposerLogo from "@/components/common/WorkComposerLogo";
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_DOCUMENTS,
  LEGAL_EFFECTIVE_DATE,
  type LegalDocSlug,
} from "./legalData";

type Props = {
  activeSlug: LegalDocSlug | "index";
  title: string;
  subtitle: string;
  lastUpdated?: string;
  children: ReactNode;
};

export default function LegalPageShell({
  activeSlug,
  title,
  subtitle,
  lastUpdated = LEGAL_EFFECTIVE_DATE,
  children,
}: Props) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/70 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity"
            >
              <WorkComposerLogo size="sm" variant="dark" />
            </Link>
            <span className="hidden sm:inline-block h-4 w-px bg-slate-800" />
            <Link
              href="/legal"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
              Legal Center
            </Link>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <Link
              href="/authenticate/login"
              className="hidden sm:inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 hover:text-white transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/authenticate/signup"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-24 space-y-6">
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-4">
                <h2 className="px-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Legal Documents
                </h2>
                <nav className="space-y-1">
                  <Link
                    href="/legal"
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      activeSlug === "index"
                        ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                        : "text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Overview</span>
                  </Link>
                  {LEGAL_DOCUMENTS.map((doc) => {
                    const isActive = activeSlug === doc.slug;
                    return (
                      <Link
                        key={doc.slug}
                        href={doc.href}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                            : "text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent"
                        }`}
                      >
                        <FileText className="h-4 w-4 shrink-0" />
                        <span>{doc.shortTitle}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Mail className="h-3.5 w-3.5 text-indigo-400" />
                  Legal Contact
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Questions about policies, privacy requests, or DPA execution?
                </p>
                <a
                  href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                  className="inline-block text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  {LEGAL_CONTACT_EMAIL}
                </a>
              </div>
            </div>
          </aside>

          {/* Document Body */}
          <main className="lg:col-span-9 min-w-0">
            <div className="mb-8 border-b border-slate-800/80 pb-6 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-950/40 px-3 py-1 text-xs font-medium text-indigo-300">
                <span>Effective Date: {lastUpdated}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {title}
              </h1>
              <p className="text-base text-slate-400 leading-relaxed max-w-3xl">
                {subtitle}
              </p>
            </div>

            {children}
          </main>
        </div>
      </div>

      {/* Compact Footer */}
      <footer className="border-t border-slate-800/60 bg-slate-950 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© 2026 WorkComposer. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/legal" className="hover:text-slate-300 transition-colors">
              Legal Center
            </Link>
            <Link
              href="/legal/privacy-policy"
              className="hover:text-slate-300 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/legal/terms-and-conditions"
              className="hover:text-slate-300 transition-colors"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href="/legal/cookie-policy"
              className="hover:text-slate-300 transition-colors"
            >
              Cookie Policy
            </Link>
            <Link
              href="/legal/agreements"
              className="hover:text-slate-300 transition-colors"
            >
              Agreements
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
