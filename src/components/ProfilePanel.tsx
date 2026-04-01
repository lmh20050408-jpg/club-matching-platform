"use client";

import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { CoreGoal, Concern } from "@/types/user";
import type { ActivityFormat, SocialStyle, TimeCommitment } from "@/types/club";

// ---------------------------------------------------------------------------
// Dimension configs
// ---------------------------------------------------------------------------

interface SingleDim {
  kind: "single";
  key: "timeCommitment" | "socialStyle";
  label: string;
  icon: string;
  color: string;
  options: { value: string; label: string }[];
}

interface MultiDim {
  kind: "multi";
  key: "coreGoals" | "activityPreferences" | "concerns";
  label: string;
  icon: string;
  color: string;
  max: number;
  options: { value: string; label: string }[];
}

type DimensionConfig = SingleDim | MultiDim;

const DIMENSIONS: DimensionConfig[] = [
  {
    kind: "multi",
    key: "coreGoals",
    label: "核心目标",
    icon: "🎯",
    color: "indigo",
    max: 2,
    options: [
      { value: "社交", label: "社交" },
      { value: "兴趣", label: "兴趣" },
      { value: "技能", label: "技能" },
      { value: "成长", label: "成长" },
      { value: "体验", label: "体验" },
    ],
  },
  {
    kind: "multi",
    key: "activityPreferences",
    label: "活动偏好",
    icon: "🎨",
    color: "purple",
    max: 2,
    options: [
      { value: "表达", label: "表达展示" },
      { value: "创作", label: "创作产出" },
      { value: "组织", label: "组织协作" },
      { value: "竞技", label: "竞技训练" },
      { value: "轻参与", label: "轻松参与" },
    ],
  },
  {
    kind: "single",
    key: "timeCommitment",
    label: "时间投入",
    icon: "⏱️",
    color: "emerald",
    options: [
      { value: "1-2h", label: "1-2h / 周" },
      { value: "3-5h", label: "3-5h / 周" },
      { value: "6h+", label: "6h+ / 周" },
    ],
  },
  {
    kind: "single",
    key: "socialStyle",
    label: "社交风格",
    icon: "💬",
    color: "amber",
    options: [
      { value: "热闹", label: "热闹" },
      { value: "小团队", label: "小团队" },
      { value: "轻社交", label: "轻社交" },
    ],
  },
  {
    kind: "multi",
    key: "concerns",
    label: "顾虑",
    icon: "⚠️",
    color: "rose",
    max: 2,
    options: [
      { value: "不想太卷", label: "不想太卷" },
      { value: "没有基础", label: "没有基础" },
      { value: "担心时间", label: "担心时间" },
      { value: "在意氛围", label: "在意氛围" },
      { value: "希望有产出", label: "希望有产出" },
      { value: "没什么担心", label: "没什么担心" },
    ],
  },
];

const COLOR_MAP: Record<string, { bg: string; bgActive: string; text: string; ring: string; border: string }> = {
  indigo: { bg: "bg-indigo-50", bgActive: "bg-indigo-100", text: "text-indigo-700", ring: "ring-indigo-500", border: "border-indigo-200" },
  purple: { bg: "bg-purple-50", bgActive: "bg-purple-100", text: "text-purple-700", ring: "ring-purple-500", border: "border-purple-200" },
  emerald: { bg: "bg-emerald-50", bgActive: "bg-emerald-100", text: "text-emerald-700", ring: "ring-emerald-500", border: "border-emerald-200" },
  amber: { bg: "bg-amber-50", bgActive: "bg-amber-100", text: "text-amber-700", ring: "ring-amber-500", border: "border-amber-200" },
  rose: { bg: "bg-rose-50", bgActive: "bg-rose-100", text: "text-rose-700", ring: "ring-rose-500", border: "border-rose-200" },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ProfilePanel() {
  const profile = useAppStore((s) => s.explicitProfile);
  const setProfile = useAppStore((s) => s.setExplicitProfile);
  const userStage = useAppStore((s) => s.userStage);
  const behavior = useAppStore((s) => s.behaviorProfile);
  const profileSummary = useAppStore((s) => s.profileSummary);

  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const stageColor: Record<string, string> = {
    探索期: "bg-blue-100 text-blue-700",
    收敛期: "bg-amber-100 text-amber-700",
    准备期: "bg-emerald-100 text-emerald-700",
  };

  function handleSingleChange(key: "timeCommitment" | "socialStyle", value: string) {
    setProfile({ [key]: value } as Partial<typeof profile>);
    setExpandedKey(null);
  }

  function handleMultiToggle(key: "coreGoals" | "activityPreferences" | "concerns", value: string, max: number) {
    const current = profile[key] as string[];
    const idx = current.indexOf(value);
    let next: string[];
    if (idx >= 0) {
      next = current.filter((v) => v !== value);
    } else if (current.length < max) {
      next = [...current, value];
    } else {
      return;
    }

    if (key === "coreGoals") setProfile({ coreGoals: next as CoreGoal[] });
    else if (key === "activityPreferences") setProfile({ activityPreferences: next as ActivityFormat[] });
    else if (key === "concerns") setProfile({ concerns: next as Concern[] });
  }

  return (
    <aside className="flex flex-col gap-5 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-gray-900">我的画像</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${stageColor[userStage] ?? ""}`}>
          {userStage}
        </span>
      </div>

      {profileSummary && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-3.5 py-3">
          <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold text-indigo-500 uppercase tracking-wider">
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">✦</span>
            AI 理解
          </div>
          <p className="text-xs leading-relaxed text-gray-600">{profileSummary}</p>
        </div>
      )}

      <p className="text-xs text-gray-400">点击标签即可修改，推荐结果将即时更新</p>

      {DIMENSIONS.map((dim) => {
        const c = COLOR_MAP[dim.color];
        const isOpen = expandedKey === dim.key;

        if (dim.kind === "single") {
          const current = profile[dim.key] as string | null;
          return (
            <div key={dim.key}>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <span>{dim.icon}</span>{dim.label}
              </label>
              <button
                onClick={() => setExpandedKey(isOpen ? null : dim.key)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                  isOpen ? `${c.border} ${c.bg} ${c.text}` : "border-gray-100 bg-gray-50 text-gray-700 hover:border-gray-200"
                }`}
              >
                <span>{current ?? "未选择"}</span>
                <svg className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {isOpen && (
                <div className="mt-2 flex flex-wrap gap-1.5 animate-fade-in">
                  {dim.options.map((opt) => {
                    const active = current === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleSingleChange(dim.key, opt.value as TimeCommitment & SocialStyle)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          active ? `${c.bgActive} ${c.text} ring-2 ${c.ring} ring-offset-1` : `bg-gray-50 text-gray-600 hover:${c.bg} hover:${c.text}`
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        }

        // multi-select dimension
        const currentArr = profile[dim.key] as string[];
        return (
          <div key={dim.key}>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <span>{dim.icon}</span>{dim.label}
              <span className="text-[10px] text-gray-300">（最多{dim.max}项）</span>
            </label>
            <button
              onClick={() => setExpandedKey(isOpen ? null : dim.key)}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                isOpen ? `${c.border} ${c.bg} ${c.text}` : "border-gray-100 bg-gray-50 text-gray-700 hover:border-gray-200"
              }`}
            >
              <span>{currentArr.length > 0 ? currentArr.join("、") : "未选择"}</span>
              <svg className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {isOpen && (
              <div className="mt-2 flex flex-wrap gap-1.5 animate-fade-in">
                {dim.options.map((opt) => {
                  const active = currentArr.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleMultiToggle(dim.key, opt.value, dim.max)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        active ? `${c.bgActive} ${c.text} ring-2 ${c.ring} ring-offset-1` : `bg-gray-50 text-gray-600 hover:${c.bg} hover:${c.text}`
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* behavior summary */}
      <div className="mt-1 border-t border-gray-100 pt-4">
        <h3 className="mb-2 text-xs font-medium text-gray-400">行为足迹</h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-gray-50 py-2">
            <div className="text-lg font-bold text-gray-800">{behavior.clickedClubIds.length}</div>
            <div className="text-[10px] text-gray-400">浏览</div>
          </div>
          <div className="rounded-xl bg-gray-50 py-2">
            <div className="text-lg font-bold text-rose-500">{behavior.favoritedClubIds.length}</div>
            <div className="text-[10px] text-gray-400">收藏</div>
          </div>
          <div className="rounded-xl bg-gray-50 py-2">
            <div className="text-lg font-bold text-indigo-500">{behavior.comparedClubIds.length}</div>
            <div className="text-[10px] text-gray-400">对比</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
