import { NextResponse } from "next/server";
import OpenAI from "openai";
import type { ExplicitProfile } from "@/types/user";

const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY ?? "",
  baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com/v1",
});

const MODEL = process.env.DEEPSEEK_CHAT_MODEL ?? "deepseek-chat";

const SYSTEM_PROMPT = `你是高校社团匹配平台的决策顾问。用户正在对比几个候选社团，你需要结合用户画像，生成一段个性化的差异分析。

## 要求
- 不要罗列属性差异（用户已经能看到对比表格），而是给出**基于用户画像的判断和建议**
- 重点关注：哪个社团更适合这个用户？为什么？有什么需要权衡的？
- 如果用户有明确顾虑（如"不想太卷""担心时间"），必须针对性地分析
- 语气像一个了解你的学长在帮你分析，自然口语化
- 控制在 80-120 字，不要分点，用连贯的自然语言
- 直接输出分析文本，不要 JSON 包装`;

interface CompareClub {
  id: string;
  name: string;
  type: string;
  format: string;
  timeCommitment: string;
  socialStyle: string;
  isInvolution: string;
  newbieFriendly: boolean;
  threshold: string;
  matchScore: number;
  level: string;
}

interface CompareRequest {
  profile: ExplicitProfile;
  clubs: CompareClub[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CompareRequest;
    const { profile, clubs } = body;

    const clubLines = clubs
      .map(
        (c) =>
          `${c.name}（${c.matchScore}分/${c.level}）：${c.type}·${c.format}·${c.timeCommitment}/周·${c.socialStyle}·${c.isInvolution}·门槛${c.threshold}${c.newbieFriendly ? "·新手友好" : ""}`,
      )
      .join("\n");

    const userContent = `## 用户画像
目标：${profile.coreGoals.join("、") || "未选择"}
偏好：${profile.activityPreferences.join("、") || "未选择"}
时间：${profile.timeCommitment ?? "未确定"}
氛围：${profile.socialStyle ?? "未确定"}
顾虑：${profile.concerns.join("、") || "无"}

## 对比社团
${clubLines}

请给出个性化的差异分析和建议。`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const completion = await client.chat.completions.create(
      {
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
        temperature: 0.6,
        max_tokens: 300,
      },
      { signal: controller.signal },
    );

    clearTimeout(timeout);

    const summary = completion.choices[0]?.message?.content?.trim() ?? "";

    if (!summary) {
      return NextResponse.json({ error: "AI 返回为空" }, { status: 502 });
    }

    return NextResponse.json({ summary });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const isAbort = message.includes("abort");
    console.error("API /api/compare error:", message);
    return NextResponse.json(
      { error: isAbort ? "请求超时" : "AI 服务异常" },
      { status: isAbort ? 504 : 500 },
    );
  }
}
