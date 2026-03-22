"use client";
// src/components/race/LogModal.tsx
import { useState } from "react";
import { api } from "@/lib/api";
import StarRating from "@/components/ui/StarRating";
import toast from "react-hot-toast";

interface LogModalProps {
  race: { id: string; raceName: string; season: number };
  existingLog?: { id: string; rating?: number; review?: { id: string; content: string } } | null;
  onClose: () => void;
  onSave: () => void;
}

export default function LogModal({ race, existingLog, onClose, onSave }: LogModalProps) {
  const [rating, setRating] = useState<number>(existingLog?.rating || 0);
  const [reviewContent, setReviewContent] = useState(existingLog?.review?.content || "");
  const [containsSpoilers, setContainsSpoilers] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"log" | "review">("log");

  const handleSave = async () => {
    setLoading(true);
    try {
      if (existingLog) {
        await api.logs.update(existingLog.id, { rating: rating || null });
        if (reviewContent.trim() && reviewContent.trim().length >= 10) {
          if (existingLog.review) {
            await api.reviews.update(existingLog.review.id, { content: reviewContent, containsSpoilers });
          } else {
            await api.reviews.create({ raceId: race.id, content: reviewContent, containsSpoilers });
          }
        }
        toast.success("Log updated!");
      } else {
        await api.logs.create({ raceId: race.id, rating: rating || null });
        if (reviewContent.trim() && reviewContent.trim().length >= 10) {
          await api.reviews.create({ raceId: race.id, content: reviewContent, containsSpoilers });
        }
        toast.success("Race logged! 🏁");
      }
      onSave();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-carbon-950/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-carbon-900 border border-[var(--border)] rounded shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
          <div>
            <h2 className="display-lg text-lg text-white">{existingLog ? "Edit Log" : "Log Race"}</h2>
            <p className="text-carbon-500 text-sm mt-0.5">{race.raceName} · {race.season}</p>
          </div>
          <button onClick={onClose} className="p-2 text-carbon-400 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--border)]">
          {(["log", "review"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 text-sm font-display font-semibold uppercase tracking-wider transition-colors ${
                tab === t ? "text-pitred-400 border-b-2 border-pitred-500" : "text-carbon-500 hover:text-carbon-300"
              }`}
            >
              {t === "log" ? "⚑ Log" : "✍ Review"}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5">
          {tab === "log" ? (
            <div className="space-y-5">
              <div>
                <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-3">Your Rating</label>
                <StarRating value={rating} onChange={setRating} size="lg" showLabel />
                {rating > 0 && (
                  <button
                    onClick={() => setRating(0)}
                    className="text-carbon-600 text-xs mt-2 hover:text-carbon-400 transition-colors"
                  >
                    Clear rating
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">Review</label>
                <textarea
                  value={reviewContent}
                  onChange={(e) => setReviewContent(e.target.value)}
                  placeholder="What did you think of this race? (min. 10 characters)"
                  rows={6}
                  className="input resize-none"
                  maxLength={5000}
                />
                <div className="flex justify-between mt-1">
                  <span className="text-carbon-600 text-xs">{reviewContent.length}/5000</span>
                  {reviewContent.length < 10 && reviewContent.length > 0 && (
                    <span className="text-pitred-400 text-xs">{10 - reviewContent.length} more chars needed</span>
                  )}
                </div>
              </div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={containsSpoilers}
                  onChange={(e) => setContainsSpoilers(e.target.checked)}
                  className="w-4 h-4 accent-pitred-500"
                />
                <span className="text-carbon-300 text-sm">Contains spoilers</span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 border-t border-[var(--border)]">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancel</button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="btn btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Saving…" : existingLog ? "Update" : "Log Race"}
          </button>
        </div>
      </div>
    </div>
  );
}
