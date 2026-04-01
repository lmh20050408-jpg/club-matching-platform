"use client";

import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { RecommendedClub, RecommendationLevel } from "@/types/club";

// ---------------------------------------------------------------------------
// Visual config
// ---------------------------------------------------------------------------

const LEVEL_STYLE: Record<RecommendationLevel, { bg: string; text: string; dot: string }> = {
  强烈推荐: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  推荐:     { bg: "bg-blue-50",    text: "text-blue-700",    dot: "bg-blue-500"    },
  可以了解: { bg: "bg-amber-50",   text: "text-amber-700",   dot: "bg-amber-500"   },
  谨慎考虑: { bg: "bg-gray-50",    text: "text-gray-500",    dot: "bg-gray-400"    },
};

function scoreColor(score: number) {
  if (score >= 85) return "text-emerald-600";
  if (score >= 70) return "text-blue-600";
  if (score >= 55) return "text-amber-600";
  return "text-gray-400";
}

function scoreTrackColor(score: number) {
  if (score >= 85) return "stroke-emerald-500";
  if (score >= 70) return "stroke-blue-500";
  if (score >= 55) return "stroke-amber-500";
  return "stroke-gray-300";
}

// ---------------------------------------------------------------------------
// Score ring (SVG circular progress)
// ---------------------------------------------------------------------------

function ScoreRing({ score }: { score: number }) {
  const r = 22;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 52 52">
        <circle cx="26" cy="26" r={r} fill="none" className="stroke-gray-100" strokeWidth="4" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          className={`${scoreTrackColor(score)} transition-all duration-500`}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className={`absolute text-base font-bold ${scoreColor(score)}`}>
        {score}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ClubCard
// ---------------------------------------------------------------------------

interface ClubCardProps {
  rec: RecommendedClub;
  onOpenDetail?: (rec: RecommendedClub) => void;
}

export default function ClubCard({ rec, onOpenDetail }: ClubCardProps) {
  const { club, matchScore, level, explanation } = rec;
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const recordClick = useAppStore((s) => s.recordClick);
  const recordCompare = useAppStore((s) => s.recordCompare);
  const favorited = useAppStore((s) => s.behaviorProfile.favoritedClubIds);
  const compared = useAppStore((s) => s.behaviorProfile.comparedClubIds);

  const isFav = favorited.includes(club.id);
  const isCompared = compared.includes(club.id);
  const [expanded, setExpanded] = useState(false);

  const ls = LEVEL_STYLE[level];

  function handleCardClick() {
    recordClick(club.id);
    setExpanded((e) => !e);
  }

  return (
    <div className="group rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* main clickable area */}
      <button
        onClick={handleCardClick}
        className="flex w-full items-start gap-4 p-5 text-left"
      >
        {/* logo */}
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gray-50 text-2xl">
          {club.logo}
        </span>

        {/* info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-bold text-gray-900">
              {club.name}
            </h3>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors duration-500 ${ls.bg} ${ls.text}`}>
              <span className={`h-1.5 w-1.5 rounded-full transition-colors duration-500 ${ls.dot}`} />
              {level}
            </span>
          </div>

          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-gray-500">
            {club.description}
          </p>

          {/* tags from club description */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {club.tags.slice(0, 4).map((tag) => (
              <span key={tag} className="rounded-md bg-gray-50 px-2 py-0.5 text-[11px] text-gray-500">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* score ring */}
        <ScoreRing score={matchScore} />
      </button>

      {/* expanded explanation */}
      {expanded && (
        <div className="border-t border-gray-50 px-5 pb-5 pt-4 animate-fade-in">
          <div className="grid gap-3 sm:grid-cols-3">
            {/* reasons */}
            <div className="rounded-xl bg-emerald-50/60 p-3">
              <h4 className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                推荐原因
              </h4>
              <ul className="space-y-1">
                {explanation.reasons.map((r, i) => (
                  <li key={i} className="text-xs leading-relaxed text-emerald-800/80">
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            {/* risks */}
            <div className="rounded-xl bg-amber-50/60 p-3">
              <h4 className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-amber-700">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                风险提醒
              </h4>
              <ul className="space-y-1">
                {explanation.risks.map((r, i) => (
                  <li key={i} className="text-xs leading-relaxed text-amber-800/80">
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            {/* next steps */}
            <div className="rounded-xl bg-blue-50/60 p-3">
              <h4 className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-blue-700">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                下一步建议
              </h4>
              <ul className="space-y-1">
                {explanation.nextSteps.map((s, i) => (
                  <li key={i} className="text-xs leading-relaxed text-blue-800/80">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* action bar */}
      <div className="flex items-center gap-2 border-t border-gray-50 px-5 py-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(club.id);
          }}
          className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
            isFav
              ? "bg-rose-50 text-rose-600"
              : "bg-gray-50 text-gray-500 hover:bg-rose-50 hover:text-rose-500"
          }`}
        >
          <svg className="h-4 w-4" fill={isFav ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          {isFav ? "已收藏" : "收藏"}
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            recordCompare(club.id);
          }}
          className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
            isCompared
              ? "bg-indigo-50 text-indigo-600"
              : "bg-gray-50 text-gray-500 hover:bg-indigo-50 hover:text-indigo-500"
          }`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          {isCompared ? "已加入对比" : "加入对比"}
        </button>

        {onOpenDetail && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              recordClick(club.id);
              onOpenDetail(rec);
            }}
            className="ml-auto flex items-center gap-1 rounded-xl bg-gray-50 px-3.5 py-2 text-xs font-medium text-gray-500 transition hover:bg-indigo-50 hover:text-indigo-600"
          >
            查看详情
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {!onOpenDetail && (
          <span className="ml-auto text-[11px] text-gray-300">
            {club.memberCount} 人 · 门槛{club.threshold}
          </span>
        )}
      </div>
    </div>
  );
}
