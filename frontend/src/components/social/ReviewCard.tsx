"use client";
// src/components/social/ReviewCard.tsx
import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useAuthStore } from "@/store/auth.store";
import { api } from "@/lib/api";
import StarRating from "@/components/ui/StarRating";
import toast from "react-hot-toast";

interface Review {
  id: string;
  content: string;
  likeCount: number;
  commentCount: number;
  containsSpoilers: boolean;
  createdAt: string;
  isLiked?: boolean;
  user: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
    isVerified: boolean;
  };
  raceLog?: { rating: number | null; watchedAt: string } | null;
}

export default function ReviewCard({ review: initial }: { review: Review }) {
  const { user } = useAuthStore();
  const [review, setReview] = useState(initial);
  const [spoilerOpen, setSpoilerOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const contentTooLong = review.content.length > 280;
  const displayContent = contentTooLong && !expanded ? review.content.slice(0, 280) + "…" : review.content;

  const handleLike = async () => {
    if (!user) return toast.error("Sign in to like reviews");
    const res = await api.reviews.like(review.id);
    setReview((r) => ({
      ...r,
      isLiked: res.data.liked,
      likeCount: r.likeCount + (res.data.liked ? 1 : -1),
    }));
  };

  return (
    <div className="card p-5 group">
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <Link href={`/u/${review.user.username}`} className="shrink-0">
          <div className="w-9 h-9 rounded-full bg-pitred-500/30 border border-pitred-500/30 flex items-center justify-center text-sm font-bold text-pitred-400 overflow-hidden">
            {review.user.avatarUrl ? (
              <img src={review.user.avatarUrl} alt={review.user.username} className="w-full h-full object-cover" />
            ) : (
              review.user.username[0].toUpperCase()
            )}
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/u/${review.user.username}`} className="font-medium text-white hover:text-pitred-400 transition-colors text-sm">
              {review.user.displayName || review.user.username}
            </Link>
            {review.user.isVerified && <span className="text-pitred-400 text-xs">✓</span>}
            <span className="text-carbon-600 text-xs">·</span>
            <span className="text-carbon-500 text-xs">{format(new Date(review.createdAt), "MMM d, yyyy")}</span>
          </div>
          {review.raceLog?.rating && (
            <div className="mt-1">
              <StarRating value={review.raceLog.rating} readOnly size="sm" />
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      {review.containsSpoilers && !spoilerOpen ? (
        <div className="bg-carbon-800 border border-[var(--border)] rounded p-3 text-center mb-3">
          <p className="text-carbon-500 text-sm mb-2">⚠️ This review contains spoilers</p>
          <button onClick={() => setSpoilerOpen(true)} className="text-pitred-400 text-xs hover:underline">
            Show anyway
          </button>
        </div>
      ) : (
        <div className="mb-3">
          <p className="text-carbon-200 text-sm leading-relaxed">{displayContent}</p>
          {contentTooLong && (
            <button onClick={() => setExpanded(!expanded)} className="text-pitred-400 text-xs mt-1 hover:underline">
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-4 text-carbon-500 text-xs">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 hover:text-pitred-400 transition-colors ${review.isLiked ? "text-pitred-400" : ""}`}
        >
          <span>{review.isLiked ? "♥" : "♡"}</span>
          <span>{review.likeCount}</span>
        </button>
        <button className="flex items-center gap-1.5 hover:text-white transition-colors">
          <span>💬</span>
          <span>{review.commentCount}</span>
        </button>
      </div>
    </div>
  );
}
