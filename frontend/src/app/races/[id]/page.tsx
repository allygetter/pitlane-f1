// src/app/races/[id]/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import StarRating from "@/components/ui/StarRating";
import ReviewCard from "@/components/social/ReviewCard";
import LogModal from "@/components/race/LogModal";
import RatingDistribution from "@/components/race/RatingDistribution";
import toast from "react-hot-toast";

export default function RaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const [data, setData] = useState<RaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [logModalOpen, setLogModalOpen] = useState(false);

  const fetchRace = async () => {
    try {
      const res = await api.races.get(id);
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRace(); }, [id]);

  const toggleWatchlist = async () => {
    if (!user) return toast.error("Sign in to use your watchlist");
    await api.logs.watchlist.toggle(id);
    fetchRace();
    toast.success(data?.isOnWatchlist ? "Removed from watchlist" : "Added to watchlist");
  };

  if (loading) return <RaceDetailSkeleton />;
  if (!data) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-carbon-500">Race not found</div>;

  const { race, ratingDist, viewerLog, isOnWatchlist } = data;
  const raceDateStr = format(new Date(race.date), "EEEE d MMMM yyyy");

  return (
    <div className="min-h-screen">
      {/* ── Hero Banner ──────────────────────────────── */}
      <div className="relative h-72 md:h-96 bg-carbon-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-carbon-950/20 via-carbon-950/60 to-carbon-950" />
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-6 max-w-5xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-carbon-500 text-xs mb-3 uppercase tracking-wider font-display">
            <a href="/races/seasons" className="hover:text-white transition-colors">Seasons</a>
            <span>/</span>
            <a href={`/races/seasons/${race.season}`} className="hover:text-white transition-colors">{race.season}</a>
            <span>/</span>
            <span className="text-carbon-400">Round {race.round}</span>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="badge badge-red font-mono">R{race.round}</span>
                <span className="text-carbon-400 text-sm">{raceDateStr}</span>
              </div>
              <h1 className="display-xl text-4xl md:text-6xl text-white leading-none">
                {race.raceName}
              </h1>
              <p className="text-carbon-400 mt-2 flex items-center gap-2">
                <span>🏎️</span>
                <span>{race.circuitName}</span>
                <span>·</span>
                <span>{race.locality}, {race.country}</span>
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-2 shrink-0">
              <button
                onClick={toggleWatchlist}
                className={`btn ${isOnWatchlist ? "btn-outline" : "btn-ghost"} text-sm`}
                title={isOnWatchlist ? "Remove from watchlist" : "Add to watchlist"}
              >
                {isOnWatchlist ? "✓ Watchlist" : "+ Watchlist"}
              </button>
              {!viewerLog && (
                <button onClick={() => user ? setLogModalOpen(true) : toast.error("Sign in to log races")} className="btn btn-primary">
                  Log Race
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ─────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Viewer's log */}
            {viewerLog && (
              <div className="card p-5 border-l-2 border-pitred-500">
                <h3 className="section-title text-sm mb-3">Your Take</h3>
                <div className="flex items-center gap-4">
                  {viewerLog.rating ? (
                    <StarRating value={viewerLog.rating} readOnly showLabel />
                  ) : (
                    <span className="text-carbon-500 text-sm">No rating</span>
                  )}
                  <span className="text-carbon-600 text-xs">
                    Watched {format(new Date(viewerLog.watchedAt), "MMM d, yyyy")}
                  </span>
                </div>
                {viewerLog.review && (
                  <p className="text-carbon-300 text-sm mt-3 line-clamp-3">{viewerLog.review.content}</p>
                )}
                <button
                  onClick={() => setLogModalOpen(true)}
                  className="btn btn-ghost text-xs mt-3 py-1"
                >
                  Edit Log
                </button>
              </div>
            )}

            {/* Reviews */}
            <section>
              <div className="section-header">
                <h2 className="section-title">Reviews</h2>
                <span className="text-carbon-500 text-sm">{race.totalReviews} reviews</span>
              </div>
              {race.reviews.length === 0 ? (
                <div className="card p-8 text-center text-carbon-500">
                  <p className="text-lg mb-2">No reviews yet.</p>
                  <p className="text-sm">Log this race to leave the first review.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {race.reviews.map((review: Review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>
              )}
            </section>

            {/* Race Results */}
            {race.results.length > 0 && (
              <section>
                <h2 className="section-title mb-4">Race Results</h2>
                <div className="card overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-carbon-500 text-xs uppercase tracking-wider">
                        <th className="text-left p-3 w-10">Pos</th>
                        <th className="text-left p-3">Driver</th>
                        <th className="text-left p-3 hidden md:table-cell">Team</th>
                        <th className="text-right p-3">Pts</th>
                        <th className="text-right p-3 hidden sm:table-cell">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {race.results.map((r: RaceResult, i: number) => (
                        <tr key={r.id} className={`border-b border-[var(--border)] last:border-0 hover:bg-carbon-800/50 transition-colors ${i < 3 ? "bg-gold-500/5" : ""}`}>
                          <td className="p-3">
                            <span className={`font-mono font-bold ${i === 0 ? "text-gold-400" : i === 1 ? "text-carbon-300" : i === 2 ? "text-amber-600" : "text-carbon-500"}`}>
                              {r.positionText || r.position || "—"}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              {r.fastestLap && <span className="text-purple-400 text-xs">⚡</span>}
                              <span className="font-medium text-white">
                                {r.driver.firstName[0]}. {r.driver.lastName}
                              </span>
                              {r.driver.code && (
                                <span className="badge badge-gray font-mono">{r.driver.code}</span>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-carbon-400 hidden md:table-cell">{r.constructor.name}</td>
                          <td className="p-3 text-right font-mono text-carbon-300">{r.points}</td>
                          <td className="p-3 text-right text-carbon-500 text-xs hidden sm:table-cell">{r.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Rating stats */}
            <div className="card p-5">
              <h3 className="section-title text-sm mb-4">Community Rating</h3>
              {race.avgRating ? (
                <>
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-4xl font-display font-bold text-gold-400">
                      {race.avgRating.toFixed(1)}
                    </span>
                    <span className="text-carbon-500 text-sm">/ 5.0</span>
                  </div>
                  <StarRating value={race.avgRating} readOnly />
                  <p className="text-carbon-500 text-xs mt-2">from {race.totalLogs} logs</p>
                  <div className="mt-4">
                    <RatingDistribution data={ratingDist} />
                  </div>
                </>
              ) : (
                <p className="text-carbon-500 text-sm">No ratings yet.</p>
              )}
            </div>

            {/* Race info */}
            <div className="card p-5">
              <h3 className="section-title text-sm mb-4">Race Info</h3>
              <dl className="space-y-3">
                {[
                  { label: "Season", value: race.season },
                  { label: "Round", value: `${race.round} of 24` },
                  { label: "Circuit", value: race.circuitName },
                  { label: "Country", value: race.country },
                  { label: "Total Logs", value: race.totalLogs },
                  { label: "Reviews", value: race.totalReviews },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-start gap-4">
                    <dt className="text-carbon-500 text-xs uppercase tracking-wider shrink-0">{label}</dt>
                    <dd className="text-carbon-200 text-sm text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {logModalOpen && (
        <LogModal
          race={race}
          existingLog={viewerLog}
          onClose={() => setLogModalOpen(false)}
          onSave={() => { fetchRace(); setLogModalOpen(false); }}
        />
      )}
    </div>
  );
}

// Types (simplified)
interface RaceDetail {
  race: any;
  ratingDist: any[];
  viewerLog: any;
  isOnWatchlist: boolean;
}

interface Review {
  id: string;
  content: string;
  likeCount: number;
  user: any;
}

interface RaceResult {
  id: string;
  position: number;
  positionText: string;
  points: number;
  status: string;
  fastestLap: boolean;
  driver: any;
  constructor: any;
}

function RaceDetailSkeleton() {
  return (
    <div className="min-h-screen">
      <div className="h-72 skeleton" />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="skeleton h-32" />)}
          </div>
          <div className="space-y-4">
            <div className="skeleton h-48" />
            <div className="skeleton h-40" />
          </div>
        </div>
      </div>
    </div>
  );
}
