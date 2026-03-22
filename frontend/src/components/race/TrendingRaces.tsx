// src/components/race/TrendingRaces.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import RaceCard from "./RaceCard";

export default function TrendingRaces() {
  const [races, setRaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.races.trending().then(r => setRaces(r.data.races.slice(0, 8))).finally(() => setLoading(false));
  }, []);

  return (
    <section>
      <div className="section-header">
        <h2 className="section-title red-line pl-4">🔥 Trending Now</h2>
        <Link href="/races/trending" className="text-pitred-400 text-xs hover:underline uppercase tracking-wider">
          See all →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-48" />)
          : races.slice(0, 4).map((r: any) => <RaceCard key={r.id} race={r} />)
        }
      </div>
    </section>
  );
}
