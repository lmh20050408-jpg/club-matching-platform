"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";
import type { CoreGoal, Concern } from "@/types/user";
import type { ActivityFormat, SocialStyle, TimeCommitment } from "@/types/club";

// ---------------------------------------------------------------------------
// Question definitions (mapped from PRD §6.2)
// ---------------------------------------------------------------------------

interface ChoiceOption<V extends string = string> {
  value: V;
  label: string;
  emoji: string;
  desc: string;
}

interface ChoiceQuestion<V extends string = string> {
  kind: "choice";
  id: string;
  title: string;
  subtitle: string;
  multiSelect?: number;
  options: ChoiceOption<V>[];
}

interface AiQuestion {
  kind: "ai";
  id: "aiFollowUp";
  title: string;
  subtitle: string;
}

type Question = ChoiceQuestion | AiQuestion;

const STATIC_QUESTIONS: ChoiceQuestion[] = [
  {
    kind: "choice",
    id: "coreGoals",
    title: "你更希望从社团中获得什么？",
    subtitle: "可选 1-2 项，帮助锁定推荐方向",
    multiSelect: 2,
    options: [
      { value: "社交", label: "认识朋友", emoji: "👋", desc: "扩大社交圈，融入大学生活" },
      { value: "兴趣", label: "发展兴趣", emoji: "🎨", desc: "做自己喜欢的事，探索热爱" },
      { value: "技能", label: "提升技能", emoji: "🛠️", desc: "积累作品或实战经验" },
      { value: "成长", label: "锻炼能力", emoji: "🚀", desc: "表达、组织或领导力提升" },
      { value: "体验", label: "丰富生活", emoji: "✨", desc: "先多尝试看看，不设限" },
    ] as ChoiceOption<CoreGoal>[],
  },
  {
    kind: "choice",
    id: "activityPreferences",
    title: "你更偏好哪类活动方式？",
    subtitle: "可选 1-2 项，不同社团的参与体验差异很大",
    multiSelect: 2,
    options: [
      { value: "表达", label: "表达展示型", emoji: "🎤", desc: "表演、主持、舞台展示、出镜拍摄" },
      { value: "创作", label: "创作产出型", emoji: "✏️", desc: "写作、设计、摄影、剪辑、内容策划" },
      { value: "组织", label: "组织协作型", emoji: "🤝", desc: "活动执行、运营统筹、外联沟通" },
      { value: "竞技", label: "竞技训练型", emoji: "🏆", desc: "体育、舞蹈、辩论、长期训练类" },
      { value: "轻参与", label: "轻松参与型", emoji: "☕", desc: "氛围友好、低门槛、可灵活参与" },
    ] as ChoiceOption<ActivityFormat>[],
  },
  {
    kind: "choice",
    id: "timeCommitment",
    title: "每周大概愿意投入多少时间？",
    subtitle: "提前建立时间边界，帮你排除明显不匹配的社团",
    options: [
      { value: "1-2h", label: "1-2 小时", emoji: "🌿", desc: "尽量轻量参与" },
      { value: "3-5h", label: "3-5 小时", emoji: "⚡", desc: "可以稳定参加" },
      { value: "6h+", label: "6 小时以上", emoji: "🔥", desc: "愿意认真投入" },
      { value: "不确定", label: "暂时不确定", emoji: "🤔", desc: "想先了解再决定" },
    ] as ChoiceOption<TimeCommitment | "不确定">[],
  },
  {
    kind: "choice",
    id: "socialStyle",
    title: "你更喜欢什么样的团队氛围？",
    subtitle: "社交风格影响你的日常体验，选最舒适的",
    options: [
      { value: "热闹", label: "人多热闹", emoji: "🎉", desc: "强互动、高参与感" },
      { value: "小团队", label: "小团队协作", emoji: "🧩", desc: "安全感、归属感更强" },
      { value: "轻社交", label: "轻社交", emoji: "🍃", desc: "更关注做事本身，压力小" },
      { value: "新手友好", label: "对新手包容", emoji: "🌱", desc: "希望环境友好、压力不要太大" },
    ] as ChoiceOption<SocialStyle | "新手友好">[],
  },
  {
    kind: "choice",
    id: "concerns",
    title: "加入社团时，你最在意或最担心什么？",
    subtitle: "可选 1-2 项，帮助系统规避你不想踩的坑",
    multiSelect: 2,
    options: [
      { value: "不想太卷", label: "不想太卷", emoji: "😌", desc: "希望节奏轻松、没有强制考核" },
      { value: "没有基础", label: "没有基础", emoji: "🐣", desc: "怕跟不上或不被接纳" },
      { value: "担心时间", label: "担心时间", emoji: "⏰", desc: "想兼顾学业，不想占用太多" },
      { value: "在意氛围", label: "在意氛围", emoji: "💛", desc: "不想有社交压力，希望包容友好" },
      { value: "希望有产出", label: "希望有产出", emoji: "🎯", desc: "想有实际成果，不想只是随便参与" },
      { value: "没什么担心", label: "没什么担心", emoji: "😎", desc: "想先体验看看" },
    ] as ChoiceOption<Concern>[],
  },
];

// ---------------------------------------------------------------------------
// AI follow-up question types
// ---------------------------------------------------------------------------

interface AiFollowUpData {
  question: string;
  options: { value: string; label: string }[];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function OnboardingPage() {
  const router = useRouter();
  const setExplicitProfile = useAppStore((s) => s.setExplicitProfile);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");

  // AI follow-up state
  const [aiFollowUp, setAiFollowUp] = useState<AiFollowUpData | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const questions: Question[] = [
    ...STATIC_QUESTIONS,
    {
      kind: "ai",
      id: "aiFollowUp",
      title: aiFollowUp?.question ?? "我还需要确认一个问题…",
      subtitle: "根据你前面的回答，再确认一个关键点",
    },
  ];

  const totalSteps = questions.length;
  const current = questions[step];
  const progress = ((step + 1) / totalSteps) * 100;

  // Fetch AI follow-up when entering step 5 (the AI question)
  useEffect(() => {
    if (step === STATIC_QUESTIONS.length && !aiFollowUp && !isAiLoading) {
      fetchAiFollowUp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  async function fetchAiFollowUp() {
    setIsAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error ?? "AI 服务异常");
        setIsAiLoading(false);
        return;
      }
      setAiFollowUp({
        question: data.question,
        options: data.options,
      });
      setIsAiLoading(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "网络异常";
      setAiError(msg);
      setIsAiLoading(false);
    }
  }

  const isMultiSelect = current?.kind === "choice" && (current as ChoiceQuestion).multiSelect;
  const maxSelect = isMultiSelect ? (current as ChoiceQuestion).multiSelect! : 1;

  const canProceed = (() => {
    if (!current) return false;
    if (current.kind === "ai") {
      return !!answers.aiFollowUp;
    }
    const val = answers[current.id];
    if (isMultiSelect) {
      return Array.isArray(val) && val.length > 0;
    }
    return !!val;
  })();

  const goNext = useCallback(() => {
    if (step < totalSteps - 1) {
      setDirection("forward");
      setStep((s) => s + 1);
    } else {
      handleFinish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, answers, totalSteps]);

  const goBack = useCallback(() => {
    if (step > 0) {
      setDirection("backward");
      setStep((s) => s - 1);
    }
  }, [step]);

  function handleSelect(value: string) {
    if (isMultiSelect) {
      setAnswers((prev) => {
        const arr = Array.isArray(prev[current.id]) ? [...(prev[current.id] as string[])] : [];
        const idx = arr.indexOf(value);
        if (idx >= 0) {
          arr.splice(idx, 1);
        } else if (arr.length < maxSelect) {
          arr.push(value);
        }
        return { ...prev, [current.id]: arr };
      });
    } else {
      setAnswers((prev) => ({ ...prev, [current.id]: value }));
      setTimeout(() => {
        if (step < totalSteps - 1) {
          setDirection("forward");
          setStep((s) => s + 1);
        } else {
          handleFinish();
        }
      }, 300);
    }
  }

  function handleFinish() {
    setIsGenerating(true);

    const coreGoals = (Array.isArray(answers.coreGoals) ? answers.coreGoals : [answers.coreGoals].filter(Boolean)) as CoreGoal[];
    const activityPreferences = (Array.isArray(answers.activityPreferences) ? answers.activityPreferences : [answers.activityPreferences].filter(Boolean)) as ActivityFormat[];
    const rawTime = answers.timeCommitment as string;
    const timeCommitment = rawTime === "不确定" ? null : (rawTime as TimeCommitment) ?? null;
    const rawSocial = answers.socialStyle as string;
    const socialStyle = rawSocial === "新手友好" ? null : (rawSocial as SocialStyle) ?? null;
    const concerns = (Array.isArray(answers.concerns) ? answers.concerns : [answers.concerns].filter(Boolean)) as Concern[];

    // Build freeText from AI follow-up answer for downstream compatibility
    const aiAnswer = answers.aiFollowUp;
    const freeText = typeof aiAnswer === "string" ? aiAnswer : "";

    setExplicitProfile({
      coreGoals,
      activityPreferences,
      timeCommitment,
      socialStyle,
      concerns,
      freeText,
    });
    completeOnboarding();

    setTimeout(() => {
      router.push("/profile");
    }, 2400);
  }

  // ---- generating state ----
  if (isGenerating) {
    const goals = Array.isArray(answers.coreGoals) ? answers.coreGoals : [answers.coreGoals].filter(Boolean);
    const prefs = Array.isArray(answers.activityPreferences) ? answers.activityPreferences : [answers.activityPreferences].filter(Boolean);
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-6">
        <div className="flex flex-col items-center gap-6">
          <div className="relative flex h-20 w-20 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-500" />
            <span className="text-3xl">✦</span>
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900">正在进入 AI 对话…</h2>
            <p className="mt-2 text-gray-500">AI 将基于你的回答生成个性化画像</p>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {goals.map((g, i) => (
              <span key={g} className={`rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700 animate-fade-in`} style={{ animationDelay: `${i * 150}ms` }}>
                {g}
              </span>
            ))}
            {prefs.map((p, i) => (
              <span key={p} className={`rounded-full bg-purple-100 px-3 py-1 text-sm font-medium text-purple-700 animate-fade-in`} style={{ animationDelay: `${(goals.length + i) * 150}ms` }}>
                {p}
              </span>
            ))}
            {answers.timeCommitment && (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700 animate-fade-in" style={{ animationDelay: `${(goals.length + prefs.length) * 150}ms` }}>
                每周 {answers.timeCommitment as string}
              </span>
            )}
            {answers.socialStyle && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-700 animate-fade-in" style={{ animationDelay: `${(goals.length + prefs.length + 1) * 150}ms` }}>
                {answers.socialStyle as string}
              </span>
            )}
          </div>
        </div>
      </main>
    );
  }

  // ---- AI loading state for Q6 ----
  const isAiStep = current?.kind === "ai";

  // ---- question card ----
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-6">
      <div className="pointer-events-none absolute -left-40 top-0 h-[400px] w-[400px] rounded-full bg-indigo-100/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-[350px] w-[350px] rounded-full bg-purple-100/50 blur-3xl" />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center">
        {/* progress bar */}
        <div className="mb-2 flex w-full items-center justify-between text-sm text-gray-400">
          <span>{step + 1} / {totalSteps}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="mb-8 h-1.5 w-full overflow-hidden rounded-full bg-gray-200/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* card */}
        <div
          key={step}
          className={`w-full rounded-3xl bg-white/90 p-8 shadow-xl shadow-indigo-100/30 backdrop-blur ${
            direction === "forward" ? "animate-slide-in-right" : "animate-slide-in-left"
          }`}
        >
          <h2 className="text-2xl font-bold leading-snug text-gray-900">
            {isAiStep && isAiLoading ? "我还需要确认一个问题…" : current.title}
          </h2>
          <p className="mt-2 text-sm text-gray-400">{current.subtitle}</p>

          {isMultiSelect && (
            <p className="mt-1 text-xs text-indigo-400">最多选 {maxSelect} 项</p>
          )}

          {/* AI loading / error state */}
          {isAiStep && isAiLoading && (
            <div className="mt-8 flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-500" />
              <p className="text-sm text-gray-400">正在整理你的回答…</p>
            </div>
          )}

          {isAiStep && aiError && !isAiLoading && (
            <div className="mt-6 flex flex-col items-center gap-3">
              <p className="text-sm text-red-400">{aiError}</p>
              <button
                onClick={() => fetchAiFollowUp()}
                className="rounded-xl bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-100"
              >
                重试
              </button>
              <button
                onClick={() => handleFinish()}
                className="text-xs text-gray-400 transition hover:text-gray-600"
              >
                跳过这一步，直接生成画像
              </button>
            </div>
          )}

          {/* AI follow-up options */}
          {isAiStep && aiFollowUp && !isAiLoading && (
            <div className="mt-6 flex flex-col gap-3">
              {aiFollowUp.options.map((opt) => {
                const selected = answers.aiFollowUp === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => handleSelect(opt.value)}
                    className={`group flex items-center gap-4 rounded-2xl border-2 px-5 py-4 text-left transition-all ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-100/40"
                        : "border-gray-100 bg-white hover:border-indigo-200 hover:bg-indigo-50/30"
                    }`}
                  >
                    <div className="font-semibold text-gray-900">{opt.label}</div>
                    {selected && (
                      <span className="ml-auto text-indigo-500">
                        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Static choice options */}
          {current.kind === "choice" && (
            <div className="mt-6 flex flex-col gap-3">
              {(current as ChoiceQuestion).options.map((opt) => {
                const val = answers[current.id];
                const selected = isMultiSelect
                  ? Array.isArray(val) && val.includes(opt.value)
                  : val === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => handleSelect(opt.value)}
                    className={`group flex items-center gap-4 rounded-2xl border-2 px-5 py-4 text-left transition-all ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 shadow-md shadow-indigo-100/40"
                        : "border-gray-100 bg-white hover:border-indigo-200 hover:bg-indigo-50/30"
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-xl transition-transform group-hover:scale-110">
                      {opt.emoji}
                    </span>
                    <div>
                      <div className="font-semibold text-gray-900">{opt.label}</div>
                      <div className="text-sm text-gray-400">{opt.desc}</div>
                    </div>
                    {selected && (
                      <span className="ml-auto text-indigo-500">
                        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* navigation */}
        <div className="mt-6 flex w-full items-center justify-between">
          <button
            onClick={goBack}
            disabled={step === 0}
            className="rounded-xl px-5 py-2.5 text-sm font-medium text-gray-400 transition hover:text-gray-600 disabled:invisible"
          >
            ← 上一步
          </button>

          {(isMultiSelect || (isAiStep && aiFollowUp && !isAiLoading)) && (
            <button
              onClick={goNext}
              disabled={!canProceed}
              className="rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 px-8 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200/50 transition hover:shadow-xl disabled:opacity-40 disabled:shadow-none"
            >
              {step === totalSteps - 1 ? "生成我的画像" : "下一步 →"}
            </button>
          )}
        </div>

        {/* skip hint for AI step */}
        {isAiStep && !isAiLoading && (
          <button
            onClick={() => handleFinish()}
            className="mt-4 text-xs text-gray-300 transition hover:text-gray-500"
          >
            跳过这一步，直接生成画像
          </button>
        )}
      </div>
    </main>
  );
}
