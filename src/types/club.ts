export type ClubType = "文艺" | "技术" | "体育" | "公益" | "媒体" | "学术" | "生活";

export type ActivityFormat = "表达" | "创作" | "组织" | "竞技" | "轻参与";

export type TimeCommitment = "1-2h" | "3-5h" | "6h+";

export type Threshold = "低" | "中" | "高";

export type SocialStyle = "热闹" | "小团队" | "轻社交";

export type InvolutionLevel = "卷" | "不卷";

export interface Club {
  id: string;
  name: string;
  logo: string;
  description: string;
  type: ClubType;
  format: ActivityFormat;
  needLongTermTraining: boolean;
  timeCommitment: TimeCommitment;
  threshold: Threshold;
  socialStyle: SocialStyle;
  newbieFriendly: boolean;
  isInvolution: InvolutionLevel;
  memberCount: number;
  tags: string[];
  highlights: string[];
}

export type RecommendationLevel = "强烈推荐" | "推荐" | "可以了解" | "谨慎考虑";

export interface RecommendationExplanation {
  reasons: string[];
  risks: string[];
  nextSteps: string[];
}

export interface RecommendedClub {
  club: Club;
  matchScore: number;
  level: RecommendationLevel;
  explanation: RecommendationExplanation;
}
