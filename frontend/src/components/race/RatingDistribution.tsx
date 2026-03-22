"use client";
// src/components/race/RatingDistribution.tsx

interface DistEntry { rating: number; _count: { rating: number } }

export default function RatingDistribution({ data }: { data: DistEntry[] }) {
  const max = Math.max(...data.map((d) => d._count.rating), 1);

  const bars = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map((r) => {
    const entry = data.find((d) => d.rating === r);
    const count = entry?._count.rating || 0;
    const pct = Math.round((count / max) * 100);
    return { rating: r, count, pct };
  });

  return (
    <div className="space-y-1.5">
      {bars.map(({ rating, count, pct }) => (
        <div key={rating} className="flex items-center gap-2 text-xs">
          <span className="text-carbon-500 font-mono w-6 text-right shrink-0">{rating}</span>
          <div className="flex-1 h-2 bg-carbon-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gold-400 rounded-full transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-carbon-600 w-5 shrink-0">{count}</span>
        </div>
      ))}
    </div>
  );
}
