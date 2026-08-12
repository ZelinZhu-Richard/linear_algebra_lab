"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, Menu, Orbit, X } from "lucide-react";
import Link from "next/link";
import { SymbolPalette } from "@/components/math-input/SymbolPalette";

const navigation = [
  { href: "/learn/vectors", label: "Vectors", step: "01" },
  { href: "/learn/transformations", label: "Transformations", step: "02" },
  { href: "/learn/elimination", label: "Elimination", step: "03" },
  { href: "/learn/rank-and-pivots", label: "Rank & pivots", step: "04" },
  { href: "/learn/span-basis-independence", label: "Span & basis", step: "05" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const close = () => setMobileOpen(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMobileOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to lesson
      </a>
      <header className="app-header">
        <Link
          className="brand"
          href="/"
          prefetch={false}
          aria-label="Linear Algebra Visual Lab home"
        >
          <span className="brand-mark" aria-hidden="true">
            <Orbit size={24} />
          </span>
          <span>
            <strong>Linear Algebra</strong>
            <small>Visual Lab · MATH 347</small>
          </span>
        </Link>
        <div className="header-actions">
          <Link
            className="guide-link"
            href="/guide/math-input"
            prefetch={false}
          >
            <BookOpen size={17} aria-hidden="true" /> Type math
          </Link>
          <SymbolPalette />
          <button
            ref={menuButtonRef}
            className="mobile-menu-button"
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-controls="module-navigation"
            aria-label="Toggle module navigation"
          >
            {mobileOpen ? (
              <X aria-hidden="true" />
            ) : (
              <Menu aria-hidden="true" />
            )}
          </button>
        </div>
      </header>
      <aside
        id="module-navigation"
        className={`sidebar ${mobileOpen ? "sidebar--open" : ""}`}
        aria-label="Learning pathway"
      >
        <div className="pathway-label">Your pathway</div>
        <nav>
          {navigation.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={() => setMobileOpen(false)}
            >
              <span className="nav-step">{item.step}</span>
              <span>{item.label}</span>
              {index < navigation.length ? (
                <ChevronRight size={15} aria-hidden="true" />
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <strong>Predict first.</strong>
          <span>
            Then play, pause, manipulate, and reproduce the calculation by hand.
          </span>
        </div>
      </aside>
      <main id="main-content" className="app-main">
        {children}
      </main>
    </div>
  );
}
