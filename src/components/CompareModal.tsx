"use client";

import { useEffect, useState, useRef } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { RecommendedClub } from "@/types/club";

interface Props {
  items: RecommendedClub[];
  onClose: () => void;
  onOpenDetail: (rec: RecommendedClub) => void;
}

const COMPARE_ROWS: {
  label: string;
  key: string;
  render: (rec: RecommendedClub) => string;
}[] = [
  { label: "匹配分", key: "score", render: (r) => `${r.matchScore} 分` },
  { label: "推荐等级", key: "level", render: (r) => r.level },
  { label: "社团类型", key: "type", render: (r) => r.club.type },
  { label: "活动形式", key: "format", render: (r) => r.club.format },
  { label: "时间投入", key: "time", render: (r) => `${r.club.timeCommitment} / 周` },
  { label: "招新门槛", key: "threshold", render: (r) => r.club.threshold },
  { label: "团队氛围", key: "social", render: (r) => r.club.socialStyle },
  { label: "新手友好", key: "newbie", render: (r) => (r.club.newbieFriendly ? "✅ 是" : "❌ 否") },
  { label: "内卷程度", key: "involution", render: (r) => r.club.isInvolution },
  { label: "需长期训练", key: "training", render: (r) => (r.club.needLongTermTraining ? "是" : "否") },
  { label: "成员规模", key: "member", render: (r) => `${r.club.memberCount} 人` },
];

// ---------------------------------------------------------------------------
// Rule-based fallback (instant, used while AI loads or if AI fails)
// ---------------------------------------------------------------------------

function generateFallbackSummary(items: RecommendedClub[]): string {
  if (items.length < 2) return "";

  const diffs: string[] = [];

  const times = new Set(items.map((r) => r.club.timeCommitment));
  if (times.size > 1) {
    const min = items.reduce((a, b) => (a.club.timeCommitment < b.club.timeCommitment ? a : b));
    const max = items.reduce((a, b) => (a.club.timeCommitment > b.club.timeCommitment ? a : b));
    diffs.push(`时间投入差异明显：「${min.club.name}」仅需 ${min.club.timeCommitment}，而「${max.club.name}」需要 ${max.club.timeCommitment}`);
  }

  const thresholds = new Set(items.map((r) => r.club.threshold));
  if (thresholds.size > 1) {
    const high = items.find((r) => r.club.threshold === "高");
    const low = items.find((r) => r.club.threshold === "低");
    if (high && low) {
      diffs.push(`「${low.club.name}」门槛低更易加入，「${high.club.name}」门槛高需提前准备`);
    }
  }

  const involutions = new Set(items.map((r) => r.club.isInvolution));
  if (involutions.size > 1) {
    const chill = items.find((r) => r.club.isInvolution === "不卷");
    const intense = items.find((r) => r.club.isInvolution === "卷");
    if (chill && intense) {
      diffs.push(`节奏上「${chill.club.name}」更轻松，「${intense.club.name}」更有挑战性`);
    }
  }

  const styles = new Set(items.map((r) => r.club.socialStyle));
  if (styles.size > 1) {
    diffs.push(`社交氛围各异：${items.map((r) => `「${r.club.name}」偏${r.club.socialStyle}`).join("，")}`);
  }

  const scoreDiff = Math.abs(items[0].matchScore - items[items.length - 1].matchScore);
  if (scoreDiff >= 10) {
    const best = items.reduce((a, b) => (a.matchScore > b.matchScore ? a : b));
    diffs.push(`综合匹配度上，「${best.club.name}」（${best.matchScore}分）领先${scoreDiff}分`);
  }

  if (diffs.length === 0) {
    const names = items.map((r) => `「${r.club.name}」`);
    diffs.push(`${names.join(" 和 ")} 在核心属性上较为接近，可根据个人偏好选择`);
  }

  return diffs.join("；") + "。";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CompareModal({ items, onClose, onOpenDetail }: Props) {
  const removeCompare = useAppStore((s) => s.removeCompare);
  const recordApply = useAppStore((s) => s.recordApply);
  const appliedIds = useAppStore((s) => s.behaviorProfile.appliedClubIds);
  const profile = useAppStore((s) => s.explicitProfile);

  // AI summary state
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(false);
  const fetchedRef = useRef(false);

  const fallbackSummary = generateFallbackSummary(items);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // Fetch AI summary on mount
  useEffect(() => {
    if (fetchedRef.current || items.length < 2) return;
    fetchedRef.current = true;

    async function fetchAiSummary() {
      setAiLoading(true);
      setAiError(false);
      try {
        const clubs = items.map((r) => ({
          id: r.club.id,
          name: r.club.name,
          type: r.club.type,
          format: r.club.format,
          timeCommitment: r.club.timeCommitment,
          socialStyle: r.club.socialStyle,
          isInvolution: r.club.isInvolution,
          newbieFriendly: r.club.newbieFriendly,
          threshold: r.club.threshold,
          matchScore: r.matchScore,
          level: r.level,
        }));

        const res = await fetch("/api/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile, clubs }),
          signal: AbortSignal.timeout(25000),
        });

        if (!res.ok) {
          setAiError(true);
          setAiLoading(false);
          return;
        }

        const data = await res.json();
        setAiSummary(data.summary ?? null);
        setAiLoading(false);
      } catch {
        setAiError(true);
        setAiLoading(false);
      }
    }

    fetchAiSummary();
  }, [items, profile]);

  const levelColor: Record<string, string> = {
    强烈推荐: "text-emerald-600",
    推荐: "text-blue-600",
    可以了解: "text-amber-600",
    谨慎考虑: "text-gray-400",
  };

  const showAi = aiSummary !== null;
  const displaySummary = showAi ? aiSummary : fallbackSummary;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl animate-slide-up">
        {/* header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">社团对比</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              横向比较 {items.length} 个候选社团的关键差异
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto">
          {/* diff summary */}
          <div className="mx-6 mt-5 mb-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-indigo-700">
                <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">✦</span>
                {showAi ? "个性化差异分析" : "核心差异总结"}
              </h4>
              {aiLoading && (
                <span className="flex items-center gap-1.5 text-[11px] text-indigo-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400" />
                  正在结合你的画像分析…
                </span>
              )}
              {aiError && !aiLoading && (
                <button
                  onClick={() => {
                    fetchedRef.current = false;
                    setAiError(false);
                    setAiSummary(null);
                    setAiLoading(true);
                    const clubs = items.map((r) => ({
                      id: r.club.id, name: r.club.name, type: r.club.type,
                      format: r.club.format, timeCommitment: r.club.timeCommitment,
                      socialStyle: r.club.socialStyle, isInvolution: r.club.isInvolution,
                      newbieFriendly: r.club.newbieFriendly, threshold: r.club.threshold,
                      matchScore: r.matchScore, level: r.level,
                    }));
                    fetch("/api/compare", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ profile, clubs }),
                      signal: AbortSignal.timeout(25000),
                    })
                      .then((res) => res.ok ? res.json() : Promise.reject())
                      .then((data) => { setAiSummary(data.summary ?? null); setAiLoading(false); })
                      .catch(() => { setAiError(true); setAiLoading(false); });
                  }}
                  className="text-[11px] text-indigo-400 underline hover:text-indigo-600 transition"
                >
                  重试 AI 分析
                </button>
              )}
            </div>
            <div className="relative">
              {aiLoading && !showAi && (
                <div className="absolute inset-0 flex items-center">
                  <div className="space-y-1.5 w-full">
                    <div className="h-3.5 w-full animate-pulse rounded bg-indigo-100" />
                    <div className="h-3.5 w-4/5 animate-pulse rounded bg-indigo-100" />
                    <div className="h-3.5 w-3/5 animate-pulse rounded bg-indigo-100" />
                  </div>
                </div>
              )}
              <p className={`text-sm leading-relaxed transition-opacity duration-500 ${
                aiLoading && !showAi ? "opacity-0" : "opacity-100"
              } ${showAi ? "text-indigo-900" : "text-indigo-800/80"}`}>
                {displaySummary}
              </p>
            </div>
            {showAi && (
              <p className="mt-2 text-[10px] text-indigo-400">基于你的画像生成的个性化分析</p>
            )}
          </div>

          {/* table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="w-28 px-4 py-4 text-left text-xs font-medium text-gray-400" />
                  {items.map((rec) => (
                    <th key={rec.club.id} className="px-4 py-4 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-3xl">{rec.club.logo}</span>
                        <button
                          onClick={() => onOpenDetail(rec)}
                          className="text-sm font-bold text-gray-900 hover:text-indigo-600 transition"
                        >
                          {rec.club.name}
                        </button>
                        <button
                          onClick={() => removeCompare(rec.club.id)}
                          className="text-[10px] text-gray-300 hover:text-rose-400 transition"
                        >
                          移除
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row, ri) => (
                  <tr key={row.key} className={ri % 2 === 0 ? "bg-gray-50/50" : ""}>
                    <td className="px-4 py-3 text-xs font-medium text-gray-400">{row.label}</td>
                    {items.map((rec) => {
                      const val = row.render(rec);
                      const isLevel = row.key === "level";
                      const isScore = row.key === "score";
                      return (
                        <td
                          key={rec.club.id}
                          className={`px-4 py-3 text-center text-sm font-medium ${
                            isLevel
                              ? levelColor[rec.level] ?? "text-gray-700"
                              : isScore
                                ? rec.matchScore >= 70 ? "text-indigo-600 font-bold" : "text-gray-700"
                                : "text-gray-700"
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* action row */}
          <div className="mx-6 mb-6 grid gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
            {items.map((rec) => {
              const done = appliedIds.includes(rec.club.id);
              return (
                <button
                  key={rec.club.id}
                  onClick={() => !done && recordApply(rec.club.id)}
                  disabled={done}
                  className={`rounded-2xl py-3 text-sm font-semibold transition ${
                    done
                      ? "bg-gray-100 text-gray-400"
                      : "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm hover:shadow-md"
                  }`}
                >
                  {done ? `✓ 已报名 ${rec.club.name}` : `报名 ${rec.club.name}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
