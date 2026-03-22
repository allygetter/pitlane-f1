// src/app/feed/page.tsx
"use client";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";

const ACTIVITY_LABELS: Record<string, string> = {
  LOGGED_RACE: "watched",
  RATED_RACE: "rated",
  WROTE_REVIEW: "reviewed",
  LIKED_REVIEW: "liked a review of",
  COMMENTED: "commented on",
  FOLLOWED_USER: "followed",
  ADDED_WATCHLIST: "added to watchlist",
};

export default function FeedPage() {
  const { user } = useAuthStore();
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const loadFeed = async (p = 1) => {
    const res = await api.feed.get(p);
    if (p === 1) setActivities(res.data.activities);
    else setActivities((prev) => [...prev, ...res.data.activities]);
    setHasMore(res.data.hasMore);
    setLoading(false);
  };

  useEffect(() => { if (user) loadFeed(); }, [user]);

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center text-center px-4">
        <div>
          <p className="text-5xl mb-4">🏁</p>
          <h2 className="display-lg text-3xl text-white mb-2">Your Feed Awaits</h2>
          <p className="text-carbon-500 mb-6">Follow other fans to see their race logs and reviews here.</p>
          <Link href="/login" className="btn btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="section-title mb-6">Your Feed</h1>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20" />)}
        </div>
      ) : activities.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-4xl mb-3">🏎️</p>
          <p className="text-carbon-400">Nothing in your feed yet. Follow some F1 fans!</p>
          <Link href="/members" className="btn btn-outline mt-4">Find Members</Link>
        </div>
      ) : (
        <div className="space-y-2">
          {activities.map((a: any) => (
            <div key={a.id} className="card p-4 flex items-center gap-3">
              <Link href={`/u/${a.user.username}`}>
                <div className="w-9 h-9 rounded-full bg-pitred-500/20 border border-pitred-500/30 flex items-center justify-center text-sm font-bold text-pitred-400 overflow-hidden shrink-0">
                  {a.user.avatarUrl ? (
                    <img src={a.user.avatarUrl} alt={a.user.username} className="w-full h-full object-cover" />
                  ) : (
                    a.user.username[0].toUpperCase()
                  )}
                </div>
              </Link>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-carbon-300">
                  <Link href={`/u/${a.user.username}`} className="font-medium text-white hover:text-pitred-400 transition-colors">
                    {a.user.displayName || a.user.username}
                  </Link>
                  {" "}
                  <span className="text-carbon-500">{ACTIVITY_LABELS[a.type] || a.type.toLowerCase()}</span>
                  {" "}
                  {a.race && (
                    <Link href={`/races/${a.race.id}`} className="text-carbon-200 hover:text-white transition-colors">
                      {a.race.raceName}
                    </Link>
                  )}
                  {a.targetUserId && a.type === "FOLLOWED_USER" && (
                    <span className="text-carbon-200">someone</span>
                  )}
                </p>
                <p className="text-carbon-600 text-xs mt-0.5">{format(new Date(a.createdAt), "MMM d 'at' h:mm a")}</p>
              </div>
            </div>
          ))}

          {hasMore && (
            <button
              onClick={() => { const next = page + 1; setPage(next); loadFeed(next); }}
              className="btn btn-ghost w-full justify-center mt-4"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
