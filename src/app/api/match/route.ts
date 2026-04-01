import { NextResponse } from "next/server";
import OpenAI from "openai";
import { mockClubs } from "@/mock/clubs";
import type { ExplicitProfile, BehaviorProfile } from "@/types/user";

// ---------------------------------------------------------------------------
// DeepSeek client (OpenAI-compatible)
// ---------------------------------------------------------------------------

const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY ?? "",
  baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com/v1",
});

const MODEL = process.env.DEEPSEEK_CHAT_MODEL ?? "deepseek-chat";

// ---------------------------------------------------------------------------
// Request / Response types
// ---------------------------------------------------------------------------

interface MatchRequest {
  explicitProfile: ExplicitProfile;
  behaviorProfile: BehaviorProfile;
}

interface AiClubResult {
  clubId: string;
  matchScore: number;
  level: "强烈推荐" | "推荐" | "可以了解" | "谨慎考虑";
  reason: string;
  risk: string;
  nextStep: string;
}

// ---------------------------------------------------------------------------
// Build compact club summary for the prompt
// ---------------------------------------------------------------------------

function buildClubSummary() {
  return mockClubs.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    format: c.format,
    time: c.timeCommitment,
    threshold: c.threshold,
    social: c.socialStyle,
    newbie: c.newbieFriendly,
    involution: c.isInvolution,
    training: c.needLongTermTraining,
    tags: c.tags,
    desc: c.description.slice(0, 40),
  }));
}

// ---------------------------------------------------------------------------
// System prompt
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `你是高校社团推荐专家，根据用户画像为社团打分排序。

评估优先级：1.核心目标匹配 2.活动形式偏好 3.时间投入兼容（用户1-2h vs 社团6h+应大幅降分）4.社交风格 5.用户顾虑（不想太卷→降权高强度社团；没有基础→优先新手友好；担心时间→强化时间约束）6.行为信号（点击/收藏/对比提升排名）7.补充描述线索

输出JSON对象，含"recommendations"键，值为数组，按推荐度降序，包含全部社团。
元素格式：{"clubId":"ID","matchScore":0-100,"level":"强烈推荐|推荐|可以了解|谨慎考虑","reason":"15字以内","risk":"10字以内","nextStep":"10字以内"}
务必精简文字，不超字数。`;

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MatchRequest;
    const { explicitProfile, behaviorProfile } = body;

    const clubSummary = buildClubSummary();

    const userPrompt = `## 用户画像

核心目标：${explicitProfile.coreGoals.join("、") || "未选择"}
活动偏好：${explicitProfile.activityPreferences.join("、") || "未选择"}
时间投入：${explicitProfile.timeCommitment ?? "未选择"}
社交风格：${explicitProfile.socialStyle ?? "未选择"}
顾虑担心：${explicitProfile.concerns.join("、") || "无"}
补充描述：${explicitProfile.freeText || "无"}

## 用户行为

点击过的社团：${behaviorProfile.clickedClubIds.length > 0 ? behaviorProfile.clickedClubIds.join(", ") : "无"}
收藏过的社团：${behaviorProfile.favoritedClubIds.length > 0 ? behaviorProfile.favoritedClubIds.join(", ") : "无"}
对比过的社团：${behaviorProfile.comparedClubIds.length > 0 ? behaviorProfile.comparedClubIds.join(", ") : "无"}

## 社团列表

${JSON.stringify(clubSummary)}

为以上${clubSummary.length}个社团打分排序。`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    const completion = await client.chat.completions.create(
      {
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 4000,
        response_format: { type: "json_object" },
      },
      { signal: controller.signal }
    );

    clearTimeout(timeout);

    const raw = completion.choices[0]?.message?.content ?? "";

    let results: AiClubResult[];
    try {
      const parsed = JSON.parse(raw);
      // DeepSeek with json_object may wrap in a key like "recommendations"
      results = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.recommendations)
          ? parsed.recommendations
          : Array.isArray(parsed.clubs)
            ? parsed.clubs
            : Array.isArray(parsed.results)
              ? parsed.results
              : Array.isArray(parsed.data)
                ? parsed.data
                : [];
    } catch {
      console.error("Failed to parse AI response:", raw.slice(0, 500));
      return NextResponse.json({ error: "AI 返回格式异常", fallback: true }, { status: 502 });
    }

    if (results.length === 0) {
      return NextResponse.json({ error: "AI 返回空结果", fallback: true }, { status: 502 });
    }

    // Validate and normalize each result
    const validated = results
      .filter((r) => r.clubId && typeof r.matchScore === "number")
      .map((r) => ({
        clubId: r.clubId,
        matchScore: Math.min(100, Math.max(0, Math.round(r.matchScore))),
        level: (["强烈推荐", "推荐", "可以了解", "谨慎考虑"].includes(r.level)
          ? r.level
          : r.matchScore >= 85
            ? "强烈推荐"
            : r.matchScore >= 70
              ? "推荐"
              : r.matchScore >= 55
                ? "可以了解"
                : "谨慎考虑") as AiClubResult["level"],
        reason: (r.reason ?? "").slice(0, 50),
        risk: (r.risk ?? "暂无明显风险").slice(0, 30),
        nextStep: (r.nextStep ?? "可以进一步了解").slice(0, 30),
      }));

    return NextResponse.json({ recommendations: validated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const isAbort = message.includes("abort");
    console.error("API /api/match error:", message);
    return NextResponse.json(
      {
        error: isAbort ? "请求超时" : "AI 服务异常",
        detail: message,
        fallback: true,
      },
      { status: isAbort ? 504 : 500 }
    );
  }
}
