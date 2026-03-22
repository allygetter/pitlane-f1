// src/app/races/seasons/[year]/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import RaceCard from "@/components/race/RaceCard";

export default function SeasonPage() {
  const { year } = useParams<{ year: string }>();
  const { user } = useAuthStore();
  const [races, setRaces] = useState<any[]>([]);
  const [userStats, setUserStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [racesRes, statsRes] = await Promise.all([
          api.races.season(Number(year)),
          user ? api.stats.season(Number(year)) : null,
        ]);
        setRaces(racesRes.data.races);
        if (statsRes) setUserStats(statsRes.data.userStats);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [year, user]);

  const loggedIds = new Set(userStats?.loggedRaceIds || []);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-carbon-900 border-b border-[var(--border)] py-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-carbon-500 text-xs uppercase tracking-widest mb-2">Formula 1</div>
              <h1 className="display-xl text-5xl md:text-7xl text-white">{year} SEASON</h1>
              <p className="text-carbon-400 mt-2">{races.length} Grand Prix</p>
            </div>

            {userStats && (
              <div className="text-right shrink-0">
                <div className="text-pitred-400 display-lg text-3xl">{userStats.logsCount}/{userStats.totalRaces}</div>
                <div className="text-carbon-500 text-xs uppercase tracking-wider">Races Logged</div>
                <div className="mt-1 w-32 h-1.5 bg-carbon-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-pitred-500 rounded-full transition-all duration-1000"
                    style={{ width: `${userStats.completionPct}%` }}
                  />
                </div>
                <div className="text-carbon-600 text-xs mt-1">{userStats.completionPct}% complete</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Race Grid */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 24 }).map((_, i) => <div key={i} className="skeleton h-48" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {races.map((race: any) => (
              <RaceCard
                key={race.id}
                race={{ ...race, isLogged: loggedIds.has(race.id) }}
                showBadge={!!user}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
