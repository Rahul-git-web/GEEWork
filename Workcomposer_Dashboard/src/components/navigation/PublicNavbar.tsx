"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import WorkComposerLogo from "@/components/common/WorkComposerLogo";
import {
  MobileResourcesAccordion,
  ResourcesMenu,
} from "@/components/navigation/ResourcesMenu";

type PublicNavbarProps = {
  showScrollProgress?: boolean;
  scrolled?: boolean;
  scrollProgress?: number;
  mobileMenuOpen?: boolean;
  onMobileMenuOpenChange?: (open: boolean) => void;
  mobileDrawerExtras?: ReactNode;
};

export default function PublicNavbar({
  showScrollProgress = false,
  scrolled: scrolledProp,
  scrollProgress = 0,
  mobileMenuOpen: controlledOpen,
  onMobileMenuOpenChange,
  mobileDrawerExtras,
}: PublicNavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isDocs = pathname === "/docs" || pathname?.startsWith("/docs/");
  const anchorPrefix = isHome ? "" : "/";

  const [internalOpen, setInternalOpen] = useState(false);
  const [internalScrolled, setInternalScrolled] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const mobileMenuOpen = isControlled ? controlledOpen : internalOpen;
  const scrolled = scrolledProp !== undefined ? scrolledProp : internalScrolled;

  const setMobileMenuOpen = (next: boolean) => {
    if (isControlled) {
      onMobileMenuOpenChange?.(next);
    } else {
      setInternalOpen(next);
      onMobileMenuOpenChange?.(next);
    }
  };

  useEffect(() => {
    if (scrolledProp !== undefined) return;
    const onScroll = () => {
      setInternalScrolled((window.scrollY || 0) > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrolledProp]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-300 motion-reduce:transition-none ${
        scrolled
          ? "backdrop-blur-2xl bg-slate-950/92 border-slate-800/90 shadow-lg shadow-black/35"
          : "backdrop-blur-xl bg-slate-950/75 border-slate-800/50"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-2">
        <Link
          href="/"
          aria-label="GEEWork Home"
          className="inline-flex items-center min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70"
        >
          <WorkComposerLogo size="md" variant="dark" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-2 xl:gap-3 text-sm font-medium text-slate-400"
        >
          <Link
            href={`${anchorPrefix}#features`}
            className="gw-nav-pill px-3 py-1.5 rounded-lg hover:bg-slate-800/60 hover:text-white"
          >
            Features
          </Link>
          <Link
            href={`${anchorPrefix}#privacy`}
            className="gw-nav-pill px-3 py-1.5 rounded-lg hover:bg-slate-800/60 hover:text-white"
          >
            Privacy
          </Link>
          <Link
            href={`${anchorPrefix}#download`}
            className="gw-nav-pill px-3 py-1.5 rounded-lg hover:bg-slate-800/60 hover:text-white"
          >
            Download
          </Link>
          <div className="px-2">
            <ResourcesMenu />
          </div>
          <Link
            href="/docs"
            className={`gw-nav-pill px-3 py-1.5 rounded-lg hover:bg-slate-800/60 hover:text-white ${
              isDocs ? "bg-slate-800/60 text-white font-semibold" : ""
            }`}
          >
            Docs
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-menu"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>

          <Link
            href="/authenticate/login"
            className="px-2.5 sm:px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-900 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition"
          >
            Sign in
          </Link>

          <Link
            href="/authenticate/signup"
            className="gw-btn-primary px-3 sm:px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 shadow-md shadow-indigo-600/20"
          >
            Sign up
          </Link>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="public-mobile-menu"
          className="lg:hidden max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-slate-800/70 bg-slate-950/95 px-4 sm:px-6 py-4 space-y-4"
        >
          <div className="flex flex-col space-y-1 text-sm font-medium text-slate-300">
            <Link
              href={`${anchorPrefix}#features`}
              onClick={closeMenu}
              className="px-3 py-2 rounded-lg hover:bg-slate-900 hover:text-white transition"
            >
              Features
            </Link>
            <Link
              href={`${anchorPrefix}#privacy`}
              onClick={closeMenu}
              className="px-3 py-2 rounded-lg hover:bg-slate-900 hover:text-white transition"
            >
              Privacy
            </Link>
            <Link
              href={`${anchorPrefix}#download`}
              onClick={closeMenu}
              className="px-3 py-2 rounded-lg hover:bg-slate-900 hover:text-white transition"
            >
              Download
            </Link>
            <Link
              href="/docs"
              onClick={closeMenu}
              className={`px-3 py-2 rounded-lg hover:bg-slate-900 hover:text-white transition ${
                isDocs ? "bg-slate-900 text-white font-semibold" : ""
              }`}
            >
              Docs
            </Link>
            <Link
              href="/developer-api/docs/api-quickstart"
              onClick={closeMenu}
              className="px-3 py-2 rounded-lg hover:bg-slate-900 hover:text-white transition"
            >
              Developer API
            </Link>
          </div>

          <MobileResourcesAccordion onNavigate={closeMenu} />

          {mobileDrawerExtras && (
            <div className="border-t border-slate-800/70 pt-4 space-y-4">
              {mobileDrawerExtras}
            </div>
          )}
        </div>
      )}

      {showScrollProgress && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-transparent overflow-hidden"
        >
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-indigo-500 via-blue-400 to-indigo-400 transition-transform duration-150 ease-out motion-reduce:transition-none"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      )}
    </header>
  );
}
