"use client";
// src/components/ui/StarRating.tsx
import { useState } from "react";

interface StarRatingProps {
  value: number;       // 0.5 – 5
  onChange?: (v: number) => void;
  readOnly?: boolean;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const LABELS: Record<number, string> = {
  0.5: "Awful",
  1: "Bad",
  1.5: "Poor",
  2: "Mediocre",
  2.5: "OK",
  3: "Good",
  3.5: "Great",
  4: "Excellent",
  4.5: "Superb",
  5: "Masterpiece",
};

const sizeMap = { sm: 14, md: 22, lg: 30 };

export default function StarRating({ value, onChange, readOnly = false, size = "md", showLabel = false }: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const px = sizeMap[size];
  const display = readOnly ? value : (hovered || value);

  const handleMouseMove = (e: React.MouseEvent<HTMLSpanElement>, i: number) => {
    if (readOnly) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHalf = e.clientX - rect.left < rect.width / 2;
    setHovered(isHalf ? i - 0.5 : i);
  };

  const handleClick = (e: React.MouseEvent<HTMLSpanElement>, i: number) => {
    if (readOnly || !onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isHalf = e.clientX - rect.left < rect.width / 2;
    onChange(isHalf ? i - 0.5 : i);
  };

  return (
    <div className={`inline-flex items-center gap-1 ${!readOnly ? "cursor-pointer" : ""}`}>
      <div className="flex" onMouseLeave={() => !readOnly && setHovered(0)}>
        {[1, 2, 3, 4, 5].map((i) => {
          const full = display >= i;
          const half = !full && display >= i - 0.5;
          return (
            <span
              key={i}
              style={{ fontSize: px, lineHeight: 1, position: "relative", display: "inline-block" }}
              onMouseMove={(e) => handleMouseMove(e, i)}
              onClick={(e) => handleClick(e, i)}
            >
              {/* Base empty star */}
              <span style={{ color: "#2a2a2a" }}>★</span>
              {/* Filled overlay */}
              {(full || half) && (
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    color: "#f59e0b",
                    clipPath: half ? "inset(0 50% 0 0)" : "none",
                    overflow: "hidden",
                    width: half ? "200%" : "100%",
                  }}
                >
                  ★
                </span>
              )}
            </span>
          );
        })}
      </div>

      {showLabel && display > 0 && (
        <span className="text-carbon-400 text-sm ml-1">{LABELS[display]}</span>
      )}
    </div>
  );
}
