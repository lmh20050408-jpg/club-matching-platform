import type { ActivityFormat, SocialStyle, TimeCommitment } from "./club";

export type CoreGoal = "社交" | "兴趣" | "技能" | "成长" | "体验";

export type Concern =
  | "不想太卷"
  | "没有基础"
  | "担心时间"
  | "在意氛围"
  | "希望有产出"
  | "没什么担心";

export type UserStage = "探索期" | "收敛期" | "准备期";

export interface ExplicitProfile {
  coreGoals: CoreGoal[];
  activityPreferences: ActivityFormat[];
  timeCommitment: TimeCommitment | null;
  socialStyle: SocialStyle | null;
  concerns: Concern[];
  freeText: string;
}

export interface BehaviorProfile {
  clickedClubIds: string[];
  favoritedClubIds: string[];
  comparedClubIds: string[];
  appliedClubIds: string[];
}

export interface ProfileChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface UserState {
  explicitProfile: ExplicitProfile;
  behaviorProfile: BehaviorProfile;
  userStage: UserStage;
  hasCompletedOnboarding: boolean;
  hasConfirmedProfile: boolean;
  profileSummary: string;
  profileChatHistory: ProfileChatMessage[];
}
