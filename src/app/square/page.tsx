"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useAppStore } from "@/store/useAppStore";
import ProfilePanel from "@/components/ProfilePanel";
import ClubCard from "@/components/ClubCard";
import ClubDetailModal from "@/components/ClubDetailModal";
import CompareModal from "@/components/CompareModal";
import type { RecommendedClub, ClubType, TimeCommitment } from "@/types/club";

export default function SquarePage() {
  const hasCompleted = useAppStore((s) => s.hasCompletedOnboarding);
  const hasConfirmed = useAppStore((s) => s.hasConfirmedProfile);
  const isAiLoading = useAppStore((s) => s.isAiLoading);
  const aiError = useAppStore((s) => s.aiError);
  const aiResults = useAppStore((s) => s.aiResults);
  const fetchAi = useAppStore((s) => s.fetchAiRecommendations);

  // subscribe to state that drives recommendations
  const explicitProfile = useAppStore((s) => s.explicitProfile);
  useAppStore((s) => s.behaviorProfile);
  const comparedIds = useAppStore((s) => s.behaviorProfile.comparedClubIds);
  const getRecommendations = useAppStore((s) => s.getRecommendations);
  const recommendations = getRecommendations();

  // Stable fingerprint of current recommendation order/scores/levels
  const recFingerprint = recommendations.map((r) => `${r.club.id}:${r.matchScore}:${r.level}`).join("|");

  // Track recommendation changes to trigger re-entry animation + toast
  const [recVersion, setRecVersion] = useState(0);
  const [showUpdateToast, setShowUpdateToast] = useState(false);
  const prevFingerprintRef = useRef<string>("");
  useEffect(() => {
    if (prevFingerprintRef.current && prevFingerprintRef.current !== recFingerprint) {
      setRecVersion((v) => v + 1);
      setShowUpdateToast(true);
      const timer = setTimeout(() => setShowUpdateToast(false), 2000);
      return () => clearTimeout(timer);
    }
    prevFingerprintRef.current = recFingerprint;
  }, [recFingerprint]);

  // --- filter & sort state ---
  const [filterType, setFilterType] = useState<ClubType | "全部">("全部");
  const [filterTime, setFilterTime] = useState<TimeCommitment | "全部">("全部");
  const [sortBy, setSortBy] = useState<"match" | "time-asc" | "time-desc">("match");

  const filteredRecs = useMemo(() => {
    let list = recommendations;
    if (filterType !== "全部") {
      list = list.filter((r) => r.club.type === filterType);
    }
    if (filterTime !== "全部") {
      list = list.filter((r) => r.club.timeCommitment === filterTime);
    }
    if (sortBy === "time-asc") {
      const order: Record<string, number> = { "1-2h": 1, "3-5h": 2, "6h+": 3 };
      list = [...list].sort((a, b) => (order[a.club.timeCommitment] ?? 0) - (order[b.club.timeCommitment] ?? 0));
    } else if (sortBy === "time-desc") {
      const order: Record<string, number> = { "1-2h": 1, "3-5h": 2, "6h+": 3 };
      list = [...list].sort((a, b) => (order[b.club.timeCommitment] ?? 0) - (order[a.club.timeCommitment] ?? 0));
    }
    return list;
  }, [recommendations, filterType, filterTime, sortBy]);

  // modal states
  const [detailRec, setDetailRec] = useState<RecommendedClub | null>(null);
  const [showCompare, setShowCompare] = useState(false);

  const compareItems = useMemo(
    () => recommendations.filter((r) => comparedIds.includes(r.club.id)),
    [recommendations, comparedIds]
  );

  // --- auto-fetch AI on first mount when profile is confirmed ---
  const initialFetched = useRef(false);
  useEffect(() => {
    if (hasConfirmed && !initialFetched.current) {
      initialFetched.current = true;
      fetchAi();
    }
  }, [hasConfirmed, fetchAi]);

  // --- debounced re-fetch when profile changes ---
  const profileVersion = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedFetchAi = useCallback(() => {
    profileVersion.current += 1;
    const version = profileVersion.current;

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      if (version === profileVersion.current) {
        fetchAi();
      }
    }, 800);
  }, [fetchAi]);

  // track profile changes (skip initial render)
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (hasCompleted) {
      debouncedFetchAi();
    }
  }, [explicitProfile, hasCompleted, debouncedFetchAi]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-slate-50">
      {/* top bar */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              ✦
            </span>
            社团广场
          </Link>

          <div className="flex items-center gap-3">
            {/* AI status indicator */}
            {isAiLoading && (
              <span className="flex items-center gap-1.5 text-xs text-indigo-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                AI 分析中…
              </span>
            )}
            {aiResults && !isAiLoading && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                AI 推荐
              </span>
            )}
            {aiError && !isAiLoading && (
              <span className="flex items-center gap-1.5 text-xs text-amber-500">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                本地推荐
              </span>
            )}

            {!hasConfirmed && (
              <Link
                href="/onboarding"
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:shadow-md"
              >
                开始 AI 匹配
              </Link>
            )}
            {hasConfirmed && (
              <Link
                href="/profile"
                className="rounded-xl bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-100"
              >
                修改画像
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* left: profile panel */}
          <div className="w-full shrink-0 lg:w-80">
            <div className="lg:sticky lg:top-20">
              {hasConfirmed ? (
                <ProfilePanel />
              ) : (
                <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-gray-200 bg-white p-8 text-center">
                  <span className="text-4xl">✦</span>
                  <p className="text-sm text-gray-500">
                    完成 AI 匹配后，这里将展示你的个性画像，你可以随时修改以优化推荐。
                  </p>
                  <Link
                    href="/onboarding"
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:shadow-md"
                  >
                    开始 AI 匹配
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* right: recommendation list */}
          <div className="min-w-0 flex-1 pb-24">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">
                {hasConfirmed ? "为你推荐" : "全部社团"}
                <span className="ml-2 font-normal text-gray-400">
                  共 {filteredRecs.length} 个{filteredRecs.length !== recommendations.length ? ` / ${recommendations.length}` : ""}
                </span>
              </h2>
              {hasConfirmed && (
                <p className="hidden text-xs text-gray-400 sm:block">
                  {isAiLoading
                    ? "AI 正在重新分析你的画像…"
                    : "点击卡片展开解释 · 收藏或对比会微调排序"}
                </p>
              )}
            </div>

            {/* filter & sort bar */}
            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-400 shrink-0">类型</span>
                {(["全部", "文艺", "技术", "体育", "公益", "媒体", "学术", "生活"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      filterType === t
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-400 shrink-0">时间</span>
                {(["全部", "1-2h", "3-5h", "6h+"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterTime(t)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      filterTime === t
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    {t === "全部" ? "全部" : `${t}/周`}
                  </button>
                ))}
                <span className="mx-1 h-4 w-px bg-gray-200" />
                <span className="text-xs font-medium text-gray-400 shrink-0">排序</span>
                {([
                  { key: "match" as const, label: "匹配度" },
                  { key: "time-asc" as const, label: "时间↑" },
                  { key: "time-desc" as const, label: "时间↓" },
                ]).map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setSortBy(s.key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      sortBy === s.key
                        ? "bg-purple-100 text-purple-700"
                        : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* update toast */}
            {showUpdateToast && !isAiLoading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/80 px-4 py-2.5 animate-fade-in">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-[10px] text-white">✦</span>
                <p className="text-sm font-medium text-indigo-600">推荐已根据你的行为重新调整</p>
              </div>
            )}

            {/* loading overlay on list */}
            <div className={`flex flex-col gap-4 transition-opacity duration-300 ${isAiLoading ? "opacity-50" : "opacity-100"}`}>
              {/* loading skeleton at top */}
              {isAiLoading && (
                <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 animate-fade-in">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                  <p className="text-sm text-indigo-600">
                    DeepSeek AI 正在为你生成个性化推荐…
                  </p>
                </div>
              )}

              {/* error fallback notice */}
              {aiError && !isAiLoading && (
                <div className="flex items-center justify-between rounded-2xl border border-amber-100 bg-amber-50/50 px-4 py-3 animate-fade-in">
                  <p className="text-sm text-amber-700">
                    AI 推荐暂时不可用，已切换至本地智能排序
                  </p>
                  <button
                    onClick={fetchAi}
                    className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-200"
                  >
                    重试
                  </button>
                </div>
              )}

              {filteredRecs.length === 0 && !isAiLoading && (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gray-200 bg-white py-12 text-center">
                  <span className="text-3xl">🔍</span>
                  <p className="text-sm text-gray-400">没有符合筛选条件的社团</p>
                  <button
                    onClick={() => { setFilterType("全部"); setFilterTime("全部"); }}
                    className="rounded-lg bg-indigo-50 px-4 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100"
                  >
                    清除筛选
                  </button>
                </div>
              )}

              {filteredRecs.map((rec, idx) => (
                <div
                  key={`${rec.club.id}-v${recVersion}`}
                  className="animate-fade-in"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <ClubCard rec={rec} onOpenDetail={setDetailRec} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* floating compare bar */}
      {comparedIds.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur animate-slide-up">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-600">
                {comparedIds.length}
              </span>
              <div>
                <span className="text-sm font-semibold text-gray-800">
                  已加入对比
                </span>
                <span className="ml-2 text-xs text-gray-400">
                  {compareItems.map((r) => r.club.name).join("、")}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowCompare(true)}
              disabled={comparedIds.length < 2}
              className={`rounded-2xl px-6 py-2.5 text-sm font-semibold transition ${
                comparedIds.length >= 2
                  ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm hover:shadow-md"
                  : "bg-gray-100 text-gray-400 cursor-default"
              }`}
            >
              {comparedIds.length >= 2
                ? `开始对比（${comparedIds.length}）`
                : "至少选择 2 个社团"}
            </button>
          </div>
        </div>
      )}

      {/* detail modal */}
      {detailRec && (
        <ClubDetailModal rec={detailRec} onClose={() => setDetailRec(null)} />
      )}

      {/* compare modal */}
      {showCompare && compareItems.length >= 2 && (
        <CompareModal
          items={compareItems}
          onClose={() => setShowCompare(false)}
          onOpenDetail={(rec) => {
            setShowCompare(false);
            setDetailRec(rec);
          }}
        />
      )}
    </main>
  );
}
