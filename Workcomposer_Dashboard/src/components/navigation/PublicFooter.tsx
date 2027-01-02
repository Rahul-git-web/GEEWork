"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import WorkComposerLogo from "@/components/common/WorkComposerLogo";

export default function PublicFooter() {
  const pathname = usePathname();
  const anchorPrefix = pathname === "/" ? "" : "/";

  return (
    <footer className="relative z-10 border-t border-slate-800/60 py-14 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="sm:col-span-2 lg:col-span-3 space-y-4">
            <Link
              href="/"
              aria-label="GEEWork Home"
              className="inline-flex items-center min-w-0"
            >
              <WorkComposerLogo size="sm" variant="dark" />
            </Link>
            <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
              Automatic time tracking, optional blurred screenshots, and
              timezone-accurate team analytics built for transparent
              workspaces.
            </p>
            <p className="text-xs text-slate-500 pt-1">
              © {new Date().getFullYear()} GEEWork. All rights reserved.
            </p>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href={`${anchorPrefix}#features`}
                  className="hover:text-white transition"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#tracking-modes"
                  className="hover:text-white transition"
                >
                  Work time tracking
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#idle-tracking"
                  className="hover:text-white transition"
                >
                  Idle Time Tracking
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#time-attendance"
                  className="hover:text-white transition"
                >
                  Track Employee Hours
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#screenshots-activity"
                  className="hover:text-white transition"
                >
                  Screenshot Monitoring
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#usage-productivity"
                  className="hover:text-white transition"
                >
                  App &amp; Productivity Tracking
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#projects-tasks"
                  className="hover:text-white transition"
                >
                  Solutions
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#how-it-works"
                  className="hover:text-white transition"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  href="/authenticate/signup"
                  className="hover:text-white transition"
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  href={`${anchorPrefix}#download`}
                  className="hover:text-white transition"
                >
                  Download
                </Link>
              </li>
              <li>
                <Link
                  href={`${anchorPrefix}#integrations`}
                  className="hover:text-white transition"
                >
                  Slack Integration
                </Link>
              </li>
              <li>
                <Link
                  href={`${anchorPrefix}#integrations`}
                  className="hover:text-white transition"
                >
                  Jira Integration
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/docs#getting-started"
                  className="hover:text-white transition"
                >
                  System requirements
                </Link>
              </li>
              <li>
                <Link href="/docs" className="hover:text-white transition">
                  Help center
                </Link>
              </li>
              <li>
                <a
                  href="mailto:legal@workcomposer.com"
                  className="hover:text-white transition"
                >
                  Contact us
                </a>
              </li>
              <li>
                <Link
                  href="/developer-api/docs/api-quickstart"
                  className="hover:text-white transition"
                >
                  API documentation
                </Link>
              </li>
              <li>
                <Link
                  href="/docs#privacy-troubleshooting"
                  className="hover:text-white transition"
                >
                  Guides
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/docs#getting-started"
                  className="hover:text-white transition"
                >
                  About
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/legal/terms-and-conditions"
                  className="hover:text-white transition"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacy-policy"
                  className="hover:text-white transition"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/cookie-policy"
                  className="hover:text-white transition"
                >
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/agreements#dpa-overview"
                  className="hover:text-white transition"
                >
                  Data Processing Agreement
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacy-policy#sharing-processors"
                  className="hover:text-white transition"
                >
                  Subprocessors
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/agreements#acceptable-use"
                  className="hover:text-white transition"
                >
                  Acceptable Use Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacy-policy#user-rights"
                  className="hover:text-white transition"
                >
                  Your Privacy Choices
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Windows 10/11 · v1.1.0 Desktop Agent</span>
          <div className="flex items-center gap-5">
            <Link
              href="/authenticate/login"
              className="text-slate-400 hover:text-white transition font-medium"
            >
              Sign in
            </Link>
            <Link
              href="/authenticate/signup"
              className="text-indigo-400 hover:text-indigo-300 transition font-semibold"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
