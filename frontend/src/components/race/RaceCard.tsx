"use client";
// src/components/race/RaceCard.tsx
import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import StarRating from "@/components/ui/StarRating";

export interface Race {
  id: string;
  raceName: string;
  season: number;
  round: number;
  country: string;
  locality?: string;
  date: string;
  imageUrl?: string;
  avgRating?: number;
  totalLogs?: number;
  totalReviews?: number;
  isLogged?: boolean;
  userRating?: number;
}

interface RaceCardProps {
  race: Race;
  size?: "sm" | "md" | "lg";
  showBadge?: boolean;
}

const FLAG_MAP: Record<string, string> = {
  "United Kingdom": "🇬🇧", "Italy": "🇮🇹", "Monaco": "🇲🇨", "Spain": "🇪🇸",
  "Germany": "🇩🇪", "France": "🇫🇷", "Netherlands": "🇳🇱", "Belgium": "🇧🇪",
  "Austria": "🇦🇹", "Hungary": "🇭🇺", "Japan": "🇯🇵", "Singapore": "🇸🇬",
  "USA": "🇺🇸", "United States": "🇺🇸", "Mexico": "🇲🇽", "Brazil": "🇧🇷",
  "Australia": "🇦🇺", "Canada": "🇨🇦", "Bahrain": "🇧🇭", "Saudi Arabia": "🇸🇦",
  "UAE": "🇦🇪", "Abu Dhabi": "🇦🇪", "Azerbaijan": "🇦🇿", "China": "🇨🇳",
  "Qatar": "🇶🇦", "Mexico": "🇲🇽",
};

export default function RaceCard({ race, size = "md", showBadge = false }: RaceCardProps) {
  const flag = FLAG_MAP[race.country] || "🏁";
  const isLg = size === "lg";
  const isSm = size === "sm";

  return (
    <Link href={`/races/${race.id}`} className="block">
      <div className={`card card-race group relative overflow-hidden ${isLg ? "h-64" : isSm ? "h-36" : "h-48"}`}>
        {/* Background image / gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-carbon-950 via-carbon-900/60 to-carbon-800/20">
          {race.imageUrl && (
            <Image
              src={race.imageUrl}
              alt={race.raceName}
              fill
              className="object-cover opacity-30 group-hover:opacity-40 transition-opacity duration-500"
            />
          )}
          {!race.imageUrl && (
            <div className="absolute inset-0 bg-carbon-texture opacity-50" />
          )}
        </div>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          <span className="badge badge-gray font-mono text-xs">R{race.round}</span>
          {showBadge && race.isLogged && (
            <span className="badge badge-red">✓ Logged</span>
          )}
        </div>

        {/* Round number watermark */}
        <div className="absolute top-2 right-3 font-display text-7xl font-black text-white/5 leading-none select-none pointer-events-none">
          {race.round}
        </div>

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-3">
          {!isSm && (
            <div className="text-xs text-carbon-500 mb-1">
              {format(new Date(race.date), "d MMM yyyy")}
            </div>
          )}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className={`display-lg text-white leading-tight ${isLg ? "text-xl" : "text-base"}`}>
                {flag} {race.raceName.replace(" Grand Prix", "").replace(" Grand Prix", "")}
              </h3>
              <div className="text-carbon-500 text-xs mt-0.5">{race.country}</div>
            </div>

            {race.avgRating && (
              <div className="shrink-0 text-right">
                <div className="text-gold-400 font-mono text-sm font-medium">{race.avgRating.toFixed(1)}</div>
                <div className="text-carbon-600 text-xs">{race.totalLogs || 0} logs</div>
              </div>
            )}
          </div>

          {race.userRating && (
            <div className="mt-2">
              <StarRating value={race.userRating} readOnly size="sm" />
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
