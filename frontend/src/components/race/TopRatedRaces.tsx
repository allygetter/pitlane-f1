"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import RaceCard from "./RaceCard";

export default function TopRatedRaces() {
  const [races, setRaces] = useState<any[]>([]);
  useEffect(() => { api.races.topRated(8).then(r => setRaces(r.data.races)); }, []);
  return (
    <section>
      <div className="section-header">
        <h2 className="section-title red-line pl-4">⭐ All-Time Best</h2>
        <Link href="/races/top-rated" className="text-pitred-400 text-xs hover:underline uppercase tracking-wider">See all →</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {races.slice(0, 4).map((r: any, i: number) => (
          <div key={r.id} className="relative">
            <div className="absolute top-2 left-2 z-10 badge badge-gold font-mono">#{i + 1}</div>
            <RaceCard race={r} />
          </div>
        ))}
      </div>
    </section>
  );
}
