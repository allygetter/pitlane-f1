"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

export default function RecentSeasons() {
  const [seasons, setSeasons] = useState<any[]>([]);
  useEffect(() => { api.races.seasons().then(r => setSeasons(r.data.seasons.slice(0, 8))); }, []);
  return (
    <section>
      <h2 className="section-title red-line pl-4 mb-5">🗓 Browse by Season</h2>
      <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
        {seasons.map((s: any) => (
          <Link key={s.year} href={`/races/seasons/${s.year}`}
            className="card p-3 text-center hover:border-pitred-500/50 transition-colors group">
            <div className="display-lg text-xl text-white group-hover:text-pitred-400 transition-colors">{s.year}</div>
            <div className="text-carbon-600 text-xs mt-1">{s._count?.races || 0} races</div>
          </Link>
        ))}
      </div>
    </section>
  );
}
