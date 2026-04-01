import { create } from "zustand";
import type {
  Club,
  RecommendationLevel,
  RecommendedClub,
} from "@/types/club";
import type {
  ExplicitProfile,
  BehaviorProfile,
  UserStage,
  UserState,
  CoreGoal,
  ProfileChatMessage,
  Concern,
} from "@/types/user";
import { mockClubs } from "@/mock/clubs";

// ---------------------------------------------------------------------------
// Helper maps: link user profile values to club attributes for scoring
// ---------------------------------------------------------------------------

const GOAL_TYPE_AFFINITY: Record<CoreGoal, string[]> = {
  社交: ["生活", "公益"],
  兴趣: ["文艺", "生活"],
  技能: ["技术", "媒体"],
  成长: ["学术", "技术"],
  体验: ["文艺", "体育", "生活"],
};

const GOAL_FORMAT_AFFINITY: Record<CoreGoal, string[]> = {
  社交: ["轻参与", "组织"],
  兴趣: ["创作", "轻参与"],
  技能: ["创作", "竞技"],
  成长: ["组织", "竞技"],
  体验: ["轻参与", "表达"],
};

// ---------------------------------------------------------------------------
// Scoring engine
// ---------------------------------------------------------------------------

function computeMatchScore(club: Club, profile: ExplicitProfile): number {
  let score = 50;

  // --- core goal alignment (0~20) — now supports multiple goals ---
  for (const goal of profile.coreGoals) {
    const preferredTypes = GOAL_TYPE_AFFINITY[goal] ?? [];
    if (preferredTypes.includes(club.type)) score += 8;
    const preferredFormats = GOAL_FORMAT_AFFINITY[goal] ?? [];
    if (preferredFormats.includes(club.format)) score += 5;
  }

  // --- activity format match (0~15) — now supports multiple prefs ---
  for (const pref of profile.activityPreferences) {
    if (club.format === pref) score += 12;
  }

  // --- time commitment compatibility (0~10, penalty possible) ---
  if (profile.timeCommitment) {
    if (club.timeCommitment === profile.timeCommitment) {
      score += 10;
    } else if (
      (profile.timeCommitment === "1-2h" && club.timeCommitment === "6h+") ||
      (profile.timeCommitment === "6h+" && club.timeCommitment === "1-2h")
    ) {
      score -= 8;
    }
  }

  // --- social style match (0~10) ---
  if (profile.socialStyle && club.socialStyle === profile.socialStyle) {
    score += 10;
  }

  // --- newbie-friendliness bonus ---
  if (club.newbieFriendly) score += 3;

  // --- concerns-driven scoring ---
  for (const c of profile.concerns) {
    if (c === "不想太卷" && club.isInvolution === "不卷") score += 5;
    if (c === "不想太卷" && club.isInvolution === "卷") score -= 6;
    if (c === "没有基础" && club.newbieFriendly) score += 5;
    if (c === "没有基础" && club.threshold === "高") score -= 5;
    if (c === "担心时间" && club.timeCommitment === "6h+") score -= 5;
    if (c === "在意氛围" && club.socialStyle === "轻社交") score += 4;
    if (c === "希望有产出" && club.format === "创作") score += 5;
  }

  // --- keyword matching from freeText (naive) ---
  if (profile.freeText) {
    const text = profile.freeText;
    for (const tag of club.tags) {
      if (text.includes(tag)) score += 4;
    }
  }

  return Math.min(100, Math.max(0, score));
}

function applyBehaviorBoost(
  score: number,
  clubId: string,
  behavior: BehaviorProfile
): number {
  let boost = 0;
  if (behavior.clickedClubIds.includes(clubId)) boost += 3;
  if (behavior.favoritedClubIds.includes(clubId)) boost += 8;
  if (behavior.comparedClubIds.includes(clubId)) boost += 5;
  return Math.min(100, score + boost);
}

function scoreToLevel(score: number): RecommendationLevel {
  if (score >= 85) return "强烈推荐";
  if (score >= 70) return "推荐";
  if (score >= 55) return "可以了解";
  return "谨慎考虑";
}

function generateExplanation(
  club: Club,
  profile: ExplicitProfile,
  score: number
) {
  const reasons: string[] = [];
  const risks: string[] = [];
  const nextSteps: string[] = [];

  for (const goal of profile.coreGoals) {
    const preferredTypes = GOAL_TYPE_AFFINITY[goal] ?? [];
    if (preferredTypes.includes(club.type)) {
      reasons.push(`社团类型「${club.type}」与你的目标「${goal}」契合`);
    }
  }

  for (const pref of profile.activityPreferences) {
    if (club.format === pref) {
      reasons.push(`活动形式「${club.format}」正是你偏好的参与方式`);
    }
  }

  if (profile.socialStyle && club.socialStyle === profile.socialStyle) {
    reasons.push(`团队氛围「${club.socialStyle}」符合你的社交风格`);
  }

  if (profile.concerns.includes("没有基础") && club.newbieFriendly) {
    reasons.push("对新手友好，入门门槛低");
  } else if (club.newbieFriendly) {
    reasons.push("对新手友好");
  }

  if (reasons.length === 0) {
    reasons.push(`「${club.name}」在综合维度上与你有一定匹配`);
  }

  if (profile.timeCommitment === "1-2h" && club.timeCommitment === "6h+") {
    risks.push("时间投入要求较高，可能超出你的预期");
  }
  if (profile.concerns.includes("不想太卷") && club.isInvolution === "卷") {
    risks.push("社团节奏较快、强度较高");
  }
  if (profile.concerns.includes("没有基础") && !club.newbieFriendly) {
    risks.push("对零基础同学可能存在一定门槛");
  }
  if (club.threshold === "高") {
    risks.push("招新门槛较高，建议提前了解选拔要求");
  }
  if (risks.length === 0) {
    risks.push("暂无明显风险");
  }

  if (score >= 85) {
    nextSteps.push("强烈建议收藏并关注招新时间");
    nextSteps.push("可以直接准备报名");
  } else if (score >= 70) {
    nextSteps.push("建议加入对比列表，横向比较");
    nextSteps.push("可以先收藏，进一步了解");
  } else if (score >= 55) {
    nextSteps.push("建议点击查看详情");
  } else {
    nextSteps.push("可以继续浏览其他更匹配的社团");
  }

  return { reasons, risks, nextSteps };
}

// ---------------------------------------------------------------------------
// Derive user stage from behavior
// ---------------------------------------------------------------------------

function deriveUserStage(behavior: BehaviorProfile): UserStage {
  const totalFavorited = behavior.favoritedClubIds.length;
  const totalCompared = behavior.comparedClubIds.length;
  const totalClicked = behavior.clickedClubIds.length;

  if (totalFavorited >= 3 || totalCompared >= 2) return "准备期";
  if (totalFavorited >= 1 || totalClicked >= 3) return "收敛期";
  return "探索期";
}

// ---------------------------------------------------------------------------
// Store definition
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// AI recommendation types
// ---------------------------------------------------------------------------

interface AiClubResult {
  clubId: string;
  matchScore: number;
  level: "强烈推荐" | "推荐" | "可以了解" | "谨慎考虑";
  reason: string;
  risk: string;
  nextStep: string;
}

interface AppStore extends UserState {
  // --- profile mutations ---
  setExplicitProfile: (profile: Partial<ExplicitProfile>) => void;
  resetProfile: () => void;
  completeOnboarding: () => void;

  // --- AI profile dialog ---
  isProfileAiLoading: boolean;
  profileAiError: string | null;
  fetchProfileSummary: (userMessage?: string) => Promise<void>;
  confirmProfile: () => void;
  setProfileSummary: (summary: string) => void;

  // --- behavior mutations ---
  recordClick: (clubId: string) => void;
  toggleFavorite: (clubId: string) => void;
  recordCompare: (clubId: string) => void;
  removeCompare: (clubId: string) => void;
  recordApply: (clubId: string) => void;

  // --- AI recommendation ---
  aiResults: AiClubResult[] | null;
  isAiLoading: boolean;
  aiError: string | null;
  fetchAiRecommendations: () => Promise<void>;

  // --- recommendation (merges AI + local fallback + behavior boost) ---
  getRecommendations: () => RecommendedClub[];
}

const INITIAL_PROFILE: ExplicitProfile = {
  coreGoals: [],
  activityPreferences: [],
  timeCommitment: null,
  socialStyle: null,
  concerns: [],
  freeText: "",
};

const INITIAL_BEHAVIOR: BehaviorProfile = {
  clickedClubIds: [],
  favoritedClubIds: [],
  comparedClubIds: [],
  appliedClubIds: [],
};

export const useAppStore = create<AppStore>((set, get) => ({
  // --- initial state ---
  explicitProfile: { ...INITIAL_PROFILE },
  behaviorProfile: { ...INITIAL_BEHAVIOR },
  userStage: "探索期",
  hasCompletedOnboarding: false,
  hasConfirmedProfile: false,
  profileSummary: "",
  profileChatHistory: [],
  aiResults: null,
  isAiLoading: false,
  aiError: null,
  isProfileAiLoading: false,
  profileAiError: null,

  // --- profile mutations ---
  setExplicitProfile: (partial) =>
    set((s) => ({
      explicitProfile: { ...s.explicitProfile, ...partial },
    })),

  resetProfile: () =>
    set({
      explicitProfile: { ...INITIAL_PROFILE },
      behaviorProfile: { ...INITIAL_BEHAVIOR },
      userStage: "探索期",
      hasCompletedOnboarding: false,
      hasConfirmedProfile: false,
      profileSummary: "",
      profileChatHistory: [],
      aiResults: null,
      aiError: null,
    }),

  completeOnboarding: () => set({ hasCompletedOnboarding: true }),

  // --- AI profile dialog ---
  setProfileSummary: (summary) => set({ profileSummary: summary }),

  confirmProfile: () => set({ hasConfirmedProfile: true }),

  fetchProfileSummary: async (userMessage?: string) => {
    const { explicitProfile, profileChatHistory } = get();
    set({ isProfileAiLoading: true, profileAiError: null });

    const newHistory: ProfileChatMessage[] = userMessage
      ? [...profileChatHistory, { role: "user" as const, content: userMessage }]
      : [...profileChatHistory];

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ explicitProfile, chatHistory: newHistory }),
        signal: AbortSignal.timeout(35000),
      });

      const data = await res.json();

      if (!res.ok) {
        set({ isProfileAiLoading: false, profileAiError: data.error ?? "AI 服务异常" });
        return;
      }

      const assistantContent = data.followUp
        ? `${data.summary}\n\n${data.followUp}`
        : data.summary;

      const updatedHistory: ProfileChatMessage[] = [
        ...newHistory,
        { role: "assistant" as const, content: assistantContent },
      ];

      const nextState: Partial<AppStore> = {
        profileSummary: data.summary ?? "",
        profileChatHistory: updatedHistory,
        isProfileAiLoading: false,
        profileAiError: null,
      };

      if (data.updatedProfile) {
        const up = data.updatedProfile;
        nextState.explicitProfile = {
          coreGoals: up.coreGoals ?? explicitProfile.coreGoals,
          activityPreferences: up.activityPreferences ?? explicitProfile.activityPreferences,
          timeCommitment: up.timeCommitment ?? explicitProfile.timeCommitment,
          socialStyle: up.socialStyle ?? explicitProfile.socialStyle,
          concerns: up.concerns ?? explicitProfile.concerns,
          freeText: up.freeText ?? explicitProfile.freeText,
        };
      }

      set(nextState as Partial<AppStore>);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "网络异常";
      set({ isProfileAiLoading: false, profileAiError: msg });
    }
  },

  // --- behavior mutations ---
  recordClick: (clubId) =>
    set((s) => {
      const clicked = s.behaviorProfile.clickedClubIds.includes(clubId)
        ? s.behaviorProfile.clickedClubIds
        : [...s.behaviorProfile.clickedClubIds, clubId];
      const next: BehaviorProfile = { ...s.behaviorProfile, clickedClubIds: clicked };
      return { behaviorProfile: next, userStage: deriveUserStage(next) };
    }),

  toggleFavorite: (clubId) =>
    set((s) => {
      const exists = s.behaviorProfile.favoritedClubIds.includes(clubId);
      const favorited = exists
        ? s.behaviorProfile.favoritedClubIds.filter((id) => id !== clubId)
        : [...s.behaviorProfile.favoritedClubIds, clubId];
      const next: BehaviorProfile = { ...s.behaviorProfile, favoritedClubIds: favorited };
      return { behaviorProfile: next, userStage: deriveUserStage(next) };
    }),

  recordCompare: (clubId) =>
    set((s) => {
      const exists = s.behaviorProfile.comparedClubIds.includes(clubId);
      const compared = exists
        ? s.behaviorProfile.comparedClubIds.filter((id) => id !== clubId)
        : [...s.behaviorProfile.comparedClubIds, clubId];
      const next: BehaviorProfile = { ...s.behaviorProfile, comparedClubIds: compared };
      return { behaviorProfile: next, userStage: deriveUserStage(next) };
    }),

  removeCompare: (clubId) =>
    set((s) => {
      const compared = s.behaviorProfile.comparedClubIds.filter((id) => id !== clubId);
      const next: BehaviorProfile = { ...s.behaviorProfile, comparedClubIds: compared };
      return { behaviorProfile: next, userStage: deriveUserStage(next) };
    }),

  recordApply: (clubId) =>
    set((s) => {
      const applied = s.behaviorProfile.appliedClubIds.includes(clubId)
        ? s.behaviorProfile.appliedClubIds
        : [...s.behaviorProfile.appliedClubIds, clubId];
      const next: BehaviorProfile = { ...s.behaviorProfile, appliedClubIds: applied };
      return { behaviorProfile: next, userStage: deriveUserStage(next) };
    }),

  // --- AI recommendation ---
  fetchAiRecommendations: async () => {
    const { explicitProfile, behaviorProfile } = get();
    set({ isAiLoading: true, aiError: null });

    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ explicitProfile, behaviorProfile }),
        signal: AbortSignal.timeout(65000),
      });

      const data = await res.json();

      if (!res.ok || data.fallback) {
        set({ aiResults: null, isAiLoading: false, aiError: data.error ?? "AI 服务异常" });
        return;
      }

      set({
        aiResults: data.recommendations ?? null,
        isAiLoading: false,
        aiError: null,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "网络异常";
      set({ aiResults: null, isAiLoading: false, aiError: msg });
    }
  },

  // --- recommendation (merges AI + local fallback + behavior boost) ---
  getRecommendations: () => {
    const { explicitProfile, behaviorProfile, aiResults } = get();

    if (aiResults && aiResults.length > 0) {
      // Build from AI results, apply behavior boost on top
      const clubMap = new Map(mockClubs.map((c) => [c.id, c]));

      const aiMapped = aiResults
        .map((r) => {
          const club = clubMap.get(r.clubId);
          if (!club) return null;
          const boosted = applyBehaviorBoost(r.matchScore, club.id, behaviorProfile);
          const level = scoreToLevel(boosted);
          const explanation = {
            reasons: [r.reason].filter(Boolean),
            risks: [r.risk].filter(Boolean),
            nextSteps: [r.nextStep].filter(Boolean),
          };
          return { club, matchScore: boosted, level, explanation } as RecommendedClub;
        })
        .filter((x): x is RecommendedClub => x !== null);

      // Include any clubs the AI missed
      const coveredIds = new Set(aiMapped.map((r) => r.club.id));
      const uncovered = mockClubs
        .filter((c) => !coveredIds.has(c.id))
        .map((club) => {
          const baseScore = computeMatchScore(club, explicitProfile);
          const finalScore = applyBehaviorBoost(baseScore, club.id, behaviorProfile);
          return {
            club,
            matchScore: finalScore,
            level: scoreToLevel(finalScore),
            explanation: generateExplanation(club, explicitProfile, finalScore),
          } as RecommendedClub;
        });

      return [...aiMapped, ...uncovered].sort((a, b) => b.matchScore - a.matchScore);
    }

    // Fallback: local scoring
    return mockClubs
      .map((club) => {
        const baseScore = computeMatchScore(club, explicitProfile);
        const finalScore = applyBehaviorBoost(baseScore, club.id, behaviorProfile);
        const level = scoreToLevel(finalScore);
        const explanation = generateExplanation(club, explicitProfile, finalScore);
        return { club, matchScore: finalScore, level, explanation };
      })
      .sort((a, b) => b.matchScore - a.matchScore);
  },
}));
