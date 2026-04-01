"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";

export default function ProfilePage() {
  const router = useRouter();

  const hasCompleted = useAppStore((s) => s.hasCompletedOnboarding);
  const profileSummary = useAppStore((s) => s.profileSummary);
  const chatHistory = useAppStore((s) => s.profileChatHistory);
  const isLoading = useAppStore((s) => s.isProfileAiLoading);
  const aiError = useAppStore((s) => s.profileAiError);
  const explicitProfile = useAppStore((s) => s.explicitProfile);
  const fetchProfileSummary = useAppStore((s) => s.fetchProfileSummary);
  const confirmProfile = useAppStore((s) => s.confirmProfile);

  const [inputValue, setInputValue] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const initialFetched = useRef(false);

  // redirect if onboarding not done
  useEffect(() => {
    if (!hasCompleted) {
      router.replace("/onboarding");
    }
  }, [hasCompleted, router]);

  // auto-fetch initial profile summary
  useEffect(() => {
    if (hasCompleted && !initialFetched.current && chatHistory.length === 0) {
      initialFetched.current = true;
      fetchProfileSummary();
    }
  }, [hasCompleted, chatHistory.length, fetchProfileSummary]);

  // scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isLoading]);

  function handleSend() {
    const msg = inputValue.trim();
    if (!msg || isLoading) return;
    setInputValue("");
    fetchProfileSummary(msg);
  }

  function handleConfirm() {
    confirmProfile();
    router.push("/square");
  }

  if (!hasCompleted) return null;

  const TAG_COLORS: Record<string, string> = {
    coreGoals: "bg-indigo-100 text-indigo-700",
    activityPreferences: "bg-purple-100 text-purple-700",
    timeCommitment: "bg-emerald-100 text-emerald-700",
    socialStyle: "bg-amber-100 text-amber-700",
    concerns: "bg-rose-100 text-rose-700",
  };

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* header */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-lg font-bold text-transparent">
              ✦
            </span>
            <span className="text-base font-bold text-gray-900">AI 画像对话</span>
          </div>
          <button
            onClick={handleConfirm}
            disabled={!profileSummary || isLoading}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:shadow-md disabled:opacity-40 disabled:shadow-none"
          >
            确认画像，查看推荐 →
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        {/* profile card — always visible at top */}
        <div className="mb-6 shrink-0 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-gray-800">
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                ✦
              </span>
              AI 对你的理解
            </h2>
            {isLoading && chatHistory.length === 0 && (
              <span className="flex items-center gap-1.5 text-xs text-indigo-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                生成中…
              </span>
            )}
          </div>

          {profileSummary ? (
            <p className="text-sm leading-relaxed text-gray-600">
              {profileSummary}
            </p>
          ) : isLoading ? (
            <div className="space-y-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
            </div>
          ) : (
            <p className="text-sm text-gray-400">等待 AI 生成画像…</p>
          )}

          {profileSummary && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {explicitProfile.coreGoals.map((g) => (
                <span key={`g-${g}`} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG_COLORS.coreGoals}`}>{g}</span>
              ))}
              {explicitProfile.activityPreferences.map((p) => (
                <span key={`p-${p}`} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG_COLORS.activityPreferences}`}>{p}</span>
              ))}
              {explicitProfile.timeCommitment && (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG_COLORS.timeCommitment}`}>每周 {explicitProfile.timeCommitment}</span>
              )}
              {explicitProfile.socialStyle && (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG_COLORS.socialStyle}`}>{explicitProfile.socialStyle}</span>
              )}
              {explicitProfile.concerns.map((c) => (
                <span key={`c-${c}`} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG_COLORS.concerns}`}>{c}</span>
              ))}
            </div>
          )}
        </div>

        {/* chat area */}
        <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-100 bg-white shadow-sm">
          {/* messages */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {chatHistory.length === 0 && !isLoading && (
              <p className="text-center text-sm text-gray-300">
                AI 正在分析你的回答…
              </p>
            )}

            {chatHistory.map((msg, i) => (
              <div
                key={i}
                className={`mb-4 flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <span className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-xs text-white">
                    ✦
                  </span>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-50 text-gray-700"
                  }`}
                >
                  {msg.content.split("\n").map((line, li) => (
                    <p key={li} className={li > 0 ? "mt-2" : ""}>
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}

            {/* loading indicator */}
            {isLoading && (
              <div className="mb-4 flex justify-start">
                <span className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-xs text-white">
                  ✦
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl bg-gray-50 px-4 py-3">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:300ms]" />
                </div>
              </div>
            )}

            {/* error */}
            {aiError && (
              <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                {aiError}
                <button
                  onClick={() => fetchProfileSummary()}
                  className="ml-2 text-xs font-medium underline hover:no-underline"
                >
                  重试
                </button>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* input area */}
          <div className="border-t border-gray-100 px-4 py-3">
            <div className="flex items-end gap-2">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="告诉 AI 更多关于你的想法，或者直接确认画像…"
                rows={1}
                className="flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-300 outline-none transition focus:border-indigo-300 focus:bg-white"
              />
              <button
                onClick={handleSend}
                disabled={!inputValue.trim() || isLoading}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white transition hover:shadow-md disabled:opacity-30"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-7-7l7 7-7 7" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-gray-300">
              和 AI 聊聊让画像更精准，或直接点击右上角确认
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
