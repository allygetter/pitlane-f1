"use client";
// src/components/layout/Navbar.tsx
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? "bg-carbon-950/95 backdrop-blur-md border-b border-[var(--border)]" : "bg-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-1 h-6 bg-pitred-500" />
            <span className="display-lg text-xl tracking-wider text-white">
              PIT<span className="text-pitred-500">LANE</span>
            </span>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-1 ml-4">
            {[
              { href: "/races/seasons/2024", label: "2024" },
              { href: "/races/trending", label: "Trending" },
              { href: "/races/top-rated", label: "All-Time" },
              { href: "/members", label: "Members" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="px-3 py-2 text-carbon-400 hover:text-white transition-colors text-sm font-medium"
              >
                {label}
              </Link>
            ))}
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Search toggle */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2 text-carbon-400 hover:text-white transition-colors"
            aria-label="Search"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          {/* Auth */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 p-1 rounded hover:bg-carbon-800 transition"
              >
                <div className="w-8 h-8 rounded-full bg-pitred-500 flex items-center justify-center text-white text-sm font-bold overflow-hidden">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" />
                  ) : (
                    user.username[0].toUpperCase()
                  )}
                </div>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-carbon-900 border border-[var(--border)] rounded shadow-xl z-50">
                  <div className="p-3 border-b border-[var(--border)]">
                    <div className="text-sm font-medium text-white">{user.displayName || user.username}</div>
                    <div className="text-xs text-carbon-500">@{user.username}</div>
                  </div>
                  {[
                    { href: `/u/${user.username}`, label: "Profile" },
                    { href: `/u/${user.username}/logs`, label: "My Logs" },
                    { href: "/watchlist", label: "Watchlist" },
                    { href: "/settings", label: "Settings" },
                  ].map(({ href, label }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm text-carbon-300 hover:text-white hover:bg-carbon-800 transition-colors"
                    >
                      {label}
                    </Link>
                  ))}
                  <div className="border-t border-[var(--border)]">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-sm text-pitred-400 hover:text-pitred-300 hover:bg-carbon-800 transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn btn-ghost text-sm py-1.5 px-4">Sign In</Link>
              <Link href="/register" className="btn btn-primary text-sm py-1.5 px-4">Join</Link>
            </div>
          )}
        </div>
      </nav>

      {/* Search overlay */}
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      {menuOpen && <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />}
    </>
  );
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      onClose();
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] bg-carbon-950/90 backdrop-blur-sm flex items-start justify-center pt-32">
      <div className="w-full max-w-2xl mx-4 animate-slide-up">
        <form onSubmit={handleSearch}>
          <div className="relative">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search races, drivers, users…"
              className="input text-lg py-4 pl-14 pr-4"
            />
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-carbon-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </form>
        <div className="mt-3 text-center text-carbon-600 text-sm">
          Press <kbd className="bg-carbon-800 px-2 py-0.5 rounded text-carbon-400 font-mono text-xs">ESC</kbd> to close
        </div>
      </div>
      <div className="absolute inset-0 -z-10" onClick={onClose} />
    </div>
  );
}
