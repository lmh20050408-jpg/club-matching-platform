import { NextResponse } from "next/server";
import OpenAI from "openai";
import type { ExplicitProfile } from "@/types/user";

const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY ?? "",
  baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com/v1",
});

const MODEL = process.env.DEEPSEEK_CHAT_MODEL ?? "deepseek-chat";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ProfileRequest {
  explicitProfile: ExplicitProfile;
  chatHistory: ChatMessage[];
}

// ---------------------------------------------------------------------------
// System prompt — profile understanding specialist
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `你是一位高校社团匹配平台的 AI 顾问。你的任务是通过对话帮助新生建立精准的个人画像。

## 背景
用户已完成 6 道快速选择题（核心目标、活动偏好、时间投入、社交风格、顾虑担心、AI追问），你需要：
1. 基于这些回答，生成一段自然语言的**用户画像摘要**（100-150字）——不是简单复述标签，而是有洞察地描述这个人的特点、偏好和潜在需求
2. 提出**一个有深度的追问**，帮助进一步理解用户——追问应该关注标签背后的真实需求、隐性偏好或矛盾点

## 画像摘要要求
- 用第二人称"你"
- 把离散标签转化为连贯的、有洞察力的人物描述
- 识别标签组合中的**潜在矛盾或有趣模式**（比如想社交但选了轻社交，想技能但担心太卷）
- 特别注意用户的**顾虑**维度，这是反向约束信号
- 适当推断用户没有明确说出的偏好
- 语气亲和自然，像一个了解你的学长

## 追问要求
- 不要问已经知道答案的问题
- 关注用户选择背后的**深层动机**或**具体场景**
- 一次只问一个问题
- 追问方向举例：对"卷"的容忍度、是否在意社团成果产出、想独自创作还是协作、是否有特定技能或兴趣

## 输出格式（JSON）
{
  "summary": "画像摘要文本",
  "followUp": "追问内容",
  "updatedProfile": {
    "coreGoals": ["目标1", "目标2"],
    "activityPreferences": ["偏好1"],
    "timeCommitment": "原值或修正后的值",
    "socialStyle": "原值或修正后的值",
    "concerns": ["顾虑1", "顾虑2"],
    "freeText": "整合所有对话信息后的综合描述"
  }
}

如果这是后续对话（用户回复了你的追问），则：
- 根据用户回复**更新画像摘要**
- 如果还有值得追问的点，继续提一个新追问
- 如果画像已足够清晰，followUp 设为空字符串
- updatedProfile 根据新信息修正各字段`;

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ProfileRequest;
    const { explicitProfile, chatHistory } = body;

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: SYSTEM_PROMPT },
    ];

    const profileText = `核心目标：${explicitProfile.coreGoals.join("、") || "未选择"}
活动偏好：${explicitProfile.activityPreferences.join("、") || "未选择"}
时间投入：${explicitProfile.timeCommitment ?? "未选择"}
社交风格：${explicitProfile.socialStyle ?? "未选择"}
顾虑担心：${explicitProfile.concerns.join("、") || "无"}
补充描述：${explicitProfile.freeText || "无"}`;

    if (chatHistory.length === 0) {
      messages.push({
        role: "user",
        content: `用户完成了快速问答，结果如下：\n\n${profileText}\n\n请生成画像摘要和追问。`,
      });
    } else {
      messages.push({
        role: "user",
        content: `用户的初始问答结果：\n${profileText}`,
      });
      for (const msg of chatHistory) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const completion = await client.chat.completions.create(
      {
        model: MODEL,
        messages,
        temperature: 0.6,
        max_tokens: 1000,
        response_format: { type: "json_object" },
      },
      { signal: controller.signal },
    );

    clearTimeout(timeout);

    const raw = completion.choices[0]?.message?.content ?? "";

    try {
      const parsed = JSON.parse(raw);
      return NextResponse.json({
        summary: parsed.summary ?? "",
        followUp: parsed.followUp ?? "",
        updatedProfile: parsed.updatedProfile ?? null,
      });
    } catch {
      console.error("Failed to parse profile AI response:", raw.slice(0, 500));
      return NextResponse.json(
        { error: "AI 返回格式异常" },
        { status: 502 },
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const isAbort = message.includes("abort");
    console.error("API /api/profile error:", message);
    return NextResponse.json(
      { error: isAbort ? "请求超时" : "AI 服务异常" },
      { status: isAbort ? 504 : 500 },
    );
  }
}
