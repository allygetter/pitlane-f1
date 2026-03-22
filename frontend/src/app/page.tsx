// src/app/page.tsx
import { Suspense } from "react";
import Link from "next/link";
import TrendingRaces from "@/components/race/TrendingRaces";
import TopRatedRaces from "@/components/race/TopRatedRaces";
import RecentSeasons from "@/components/race/RecentSeasons";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* ── Hero ─────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-carbon-950 border-b border-[var(--border)]">
        {/* Grid background */}
        <div
          className="absolute inset-0 bg-hero-grid bg-grid-lg opacity-30"
          style={{ maskImage: "linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)" }}
        />
        {/* Red glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-pitred-500 opacity-10 blur-[100px]" />

        <div className="relative max-w-6xl mx-auto px-4 py-24 md:py-36 text-center">
          {/* Logo mark */}
          <div className="inline-flex items-center gap-3 mb-8">
            <div className="w-1 h-8 bg-pitred-500 rounded-full" />
            <span className="badge badge-red">Beta</span>
            <div className="w-1 h-8 bg-pitred-500 rounded-full" />
          </div>

          <h1 className="display-xl text-6xl md:text-8xl lg:text-9xl text-white mb-4 leading-none tracking-tighter">
            PIT<span className="text-pitred-500">LANE</span>
          </h1>
          <p className="text-carbon-400 text-lg md:text-xl max-w-lg mx-auto mb-10 font-body">
            Log every race. Rate every lap. Connect with fans who live for the grid.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register" className="btn btn-primary text-base px-8 py-3">
              Start Your Logbook
            </Link>
            <Link href="/races/seasons/2024" className="btn btn-ghost text-base px-8 py-3">
              Browse 2024 Season
            </Link>
          </div>

          {/* Stats strip */}
          <div className="flex items-center justify-center gap-8 mt-16 text-carbon-500">
            {[
              { n: "75+", label: "Seasons" },
              { n: "1,000+", label: "Races" },
              { n: "∞", label: "Memories" },
            ].map(({ n, label }) => (
              <div key={label} className="text-center">
                <div className="font-display text-2xl font-bold text-pitred-500">{n}</div>
                <div className="text-xs uppercase tracking-widest mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Content ──────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-16">
        <Suspense fallback={<SectionSkeleton title="Trending Now" />}>
          <TrendingRaces />
        </Suspense>

        <Suspense fallback={<SectionSkeleton title="Top Rated Races" />}>
          <TopRatedRaces />
        </Suspense>

        <Suspense fallback={<SectionSkeleton title="Seasons" />}>
          <RecentSeasons />
        </Suspense>
      </div>
    </div>
  );
}

function SectionSkeleton({ title }: { title: string }) {
  return (
    <section>
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-48 rounded" />
        ))}
      </div>
    </section>
  );
}
