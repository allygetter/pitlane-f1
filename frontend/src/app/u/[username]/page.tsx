// src/app/u/[username]/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import RaceCard from "@/components/race/RaceCard";
import StarRating from "@/components/ui/StarRating";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: me } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"logs" | "reviews">("logs");

  const fetchProfile = async () => {
    try {
      const [profileRes, logsRes] = await Promise.all([
        api.users.profile(username),
        api.users.logs(username),
      ]);
      setProfile(profileRes.data.user);
      setLogs(logsRes.data.logs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, [username]);

  const handleFollow = async () => {
    if (!me) return toast.error("Sign in to follow users");
    await api.users.follow(username);
    fetchProfile();
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-12"><div className="skeleton h-64 mb-6" /></div>;
  if (!profile) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-carbon-500">User not found</div>;

  const isMe = me?.username === username;

  return (
    <div className="min-h-screen">
      {/* Profile header */}
      <div className="bg-carbon-900 border-b border-[var(--border)]">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-pitred-500/20 border-2 border-pitred-500/40 flex items-center justify-center text-3xl font-bold text-pitred-400 overflow-hidden shrink-0">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt={profile.username} className="w-full h-full object-cover" />
              ) : (
                profile.username[0].toUpperCase()
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="display-lg text-2xl text-white">
                    {profile.displayName || profile.username}
                    {profile.isVerified && <span className="ml-2 text-pitred-400 text-base">✓</span>}
                  </h1>
                  <p className="text-carbon-500 text-sm">@{profile.username}</p>
                  {profile.bio && (
                    <p className="text-carbon-300 text-sm mt-2 max-w-md">{profile.bio}</p>
                  )}

                  <div className="flex gap-4 mt-3 text-sm">
                    {profile.favoriteDriver && (
                      <div className="flex items-center gap-1.5 text-carbon-400">
                        <span className="text-xs text-carbon-600 uppercase tracking-wider">Driver</span>
                        <span className="text-white capitalize">{profile.favoriteDriver.replace(/_/g, " ")}</span>
                      </div>
                    )}
                    {profile.favoriteTeam && (
                      <div className="flex items-center gap-1.5 text-carbon-400">
                        <span className="text-xs text-carbon-600 uppercase tracking-wider">Team</span>
                        <span className="text-white capitalize">{profile.favoriteTeam.replace(/_/g, " ")}</span>
                      </div>
                    )}
                  </div>
                </div>

                {!isMe && (
                  <button
                    onClick={handleFollow}
                    className={`btn shrink-0 ${profile.isFollowing ? "btn-ghost" : "btn-outline"} text-sm`}
                  >
                    {profile.isFollowing ? "Following" : "+ Follow"}
                  </button>
                )}
                {isMe && (
                  <a href="/settings" className="btn btn-ghost text-sm shrink-0">Edit Profile</a>
                )}
              </div>

              {/* Stats strip */}
              <div className="flex gap-5 mt-4 pt-4 border-t border-[var(--border)]">
                {[
                  { label: "Races", value: profile._count.raceLogs },
                  { label: "Reviews", value: profile._count.reviews },
                  { label: "Followers", value: profile._count.followers },
                  { label: "Following", value: profile._count.following },
                  { label: "Avg Rating", value: profile.avgRating ? profile.avgRating.toFixed(1) : "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="text-center">
                    <div className="text-white font-display font-bold text-lg">{value}</div>
                    <div className="text-carbon-600 text-xs uppercase tracking-wider">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--border)] bg-carbon-950">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex">
            {(["logs", "reviews"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-5 py-3 text-sm font-display font-semibold uppercase tracking-wider transition-colors border-b-2 ${
                  tab === t ? "text-pitred-400 border-pitred-500" : "text-carbon-500 border-transparent hover:text-carbon-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {tab === "logs" && (
          <div>
            {logs.length === 0 ? (
              <div className="text-center py-16 text-carbon-500">
                <p className="text-4xl mb-3">🏎️</p>
                <p>{isMe ? "You haven't logged any races yet." : `${profile.username} hasn't logged any races.`}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {logs.map((log: any) => (
                  <RaceCard
                    key={log.id}
                    race={{ ...log.race, userRating: log.rating, isLogged: true }}
                    size="sm"
                    showBadge
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "reviews" && (
          <div className="text-center py-16 text-carbon-500">
            <p>Reviews coming soon.</p>
          </div>
        )}
      </div>
    </div>
  );
}
