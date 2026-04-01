"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { RecommendedClub } from "@/types/club";

interface Props {
  rec: RecommendedClub;
  onClose: () => void;
}

export default function ClubDetailModal({ rec, onClose }: Props) {
  const { club, matchScore, level, explanation } = rec;

  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const recordApply = useAppStore((s) => s.recordApply);
  const favorited = useAppStore((s) => s.behaviorProfile.favoritedClubIds);
  const applied = useAppStore((s) => s.behaviorProfile.appliedClubIds);

  const isFav = favorited.includes(club.id);
  const isApplied = applied.includes(club.id);
  const [showReminder, setShowReminder] = useState(false);
  const [applyToast, setApplyToast] = useState(false);

  // lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  function handleApply() {
    recordApply(club.id);
    setApplyToast(true);
    setTimeout(() => setApplyToast(false), 2500);
  }

  function handleReminder() {
    setShowReminder(true);
    setTimeout(() => setShowReminder(false), 2500);
  }

  const levelColors: Record<string, string> = {
    强烈推荐: "bg-emerald-100 text-emerald-700",
    推荐: "bg-blue-100 text-blue-700",
    可以了解: "bg-amber-100 text-amber-700",
    谨慎考虑: "bg-gray-100 text-gray-500",
  };

  const scoreBg =
    matchScore >= 85
      ? "from-emerald-500 to-emerald-600"
      : matchScore >= 70
        ? "from-blue-500 to-blue-600"
        : matchScore >= 55
          ? "from-amber-500 to-amber-600"
          : "from-gray-400 to-gray-500";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* modal */}
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl animate-slide-up">
        {/* hero */}
        <div className="relative h-48 shrink-0 overflow-hidden bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50">
          {/* simulated photo grid */}
          <div className="absolute inset-0 grid grid-cols-3 gap-1 p-4 opacity-30">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-xl bg-white/60" />
            ))}
          </div>

          {/* logo overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-7xl drop-shadow-md">{club.logo}</span>
          </div>

          {/* score badge */}
          <div className={`absolute right-4 top-4 flex items-center gap-1.5 rounded-2xl bg-gradient-to-r ${scoreBg} px-3 py-1.5 shadow-lg`}>
            <span className="text-lg font-bold text-white">{matchScore}</span>
            <span className="text-[10px] text-white/80">分</span>
          </div>

          {/* close */}
          <button
            onClick={onClose}
            className="absolute left-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-gray-600 backdrop-blur transition hover:bg-white"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* body — scrollable */}
        <div className="flex-1 overflow-y-auto px-6 pb-32">
          {/* title area */}
          <div className="mt-5">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900">{club.name}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${levelColors[level]}`}>
                {level}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">
              {club.description}
            </p>
          </div>

          {/* highlights */}
          {club.highlights.length > 0 && (
            <div className="mt-5">
              <h3 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                社团亮点
              </h3>
              <div className="flex flex-wrap gap-2">
                {club.highlights.map((h, i) => (
                  <span key={i} className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* recruitment info — natural language */}
          <div className="mt-5">
            <h3 className="mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              招新信息
            </h3>
            <div className="rounded-2xl bg-gray-50 px-4 py-3.5">
              <p className="text-sm leading-relaxed text-gray-600">
                {club.description}
              </p>
              <div className="mt-2.5 flex items-center gap-3 text-xs text-gray-400">
                <span>{club.memberCount} 名成员</span>
                <span>·</span>
                <span>门槛{club.threshold}</span>
              </div>
            </div>
          </div>

          {/* AI analysis — with extracted tags woven into explanations */}
          <div className="mt-6">
            <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                ✦
              </span>
              AI 适配分析
            </h3>

            {/* extracted tags */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600">{club.type}</span>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600">{club.format}</span>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600">{club.timeCommitment}/周</span>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600">{club.socialStyle}</span>
              {club.newbieFriendly && (
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600">新手友好</span>
              )}
              {club.isInvolution === "卷" && (
                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-500">节奏较快</span>
              )}
              {club.isInvolution === "不卷" && (
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600">节奏轻松</span>
              )}
              {club.needLongTermTraining && (
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-600">需长期训练</span>
              )}
            </div>

            <div className="grid gap-3">
              {/* reasons */}
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  与你的画像匹配
                </h4>
                <ul className="space-y-1.5">
                  {explanation.reasons.map((r, i) => (
                    <li key={i} className="text-sm text-emerald-800/80 leading-relaxed">
                      · {r}
                    </li>
                  ))}
                </ul>
              </div>

              {/* risks */}
              <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  需要注意
                </h4>
                <ul className="space-y-1.5">
                  {explanation.risks.map((r, i) => (
                    <li key={i} className="text-sm text-amber-800/80 leading-relaxed">
                      · {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* activity photos placeholder */}
          <div className="mt-6">
            <h3 className="mb-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              活动掠影
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-br from-gray-100 to-gray-50"
                >
                  <span className="text-2xl opacity-30">📷</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-center text-xs text-gray-300">
              活动照片将在正式版中由社团上传
            </p>
          </div>
        </div>

        {/* sticky action bar */}
        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-100 bg-white/95 px-6 py-4 backdrop-blur">
          {/* toast overlay */}
          {(applyToast || showReminder) && (
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 rounded-xl bg-gray-900 px-4 py-2 text-sm text-white shadow-lg animate-fade-in">
              {applyToast ? "报名已提交（模拟）" : "已开启招新提醒"}
            </div>
          )}

          <div className="flex items-center gap-3">
            {/* favorite */}
            <button
              onClick={() => toggleFavorite(club.id)}
              className={`flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-medium transition ${
                isFav
                  ? "bg-rose-50 text-rose-600"
                  : "bg-gray-50 text-gray-600 hover:bg-rose-50 hover:text-rose-500"
              }`}
            >
              <svg className="h-5 w-5" fill={isFav ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              {isFav ? "已收藏" : "收藏"}
            </button>

            {/* reminder */}
            <button
              onClick={handleReminder}
              className="flex items-center gap-1.5 rounded-2xl bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-indigo-50 hover:text-indigo-600"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              招新提醒
            </button>

            {/* apply */}
            <button
              onClick={handleApply}
              disabled={isApplied}
              className={`ml-auto flex items-center gap-1.5 rounded-2xl px-6 py-2.5 text-sm font-semibold shadow-sm transition ${
                isApplied
                  ? "bg-gray-100 text-gray-400 cursor-default"
                  : "bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-md"
              }`}
            >
              {isApplied ? (
                <>
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  已报名
                </>
              ) : (
                "报名提交"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

