import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY ?? "",
  baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com/v1",
});

const MODEL = process.env.DEEPSEEK_CHAT_MODEL ?? "deepseek-chat";

const SYSTEM_PROMPT = `你是高校社团匹配平台的 AI 顾问。用户刚完成了 5 道快速选择题，你需要基于这些回答生成**一道追问选择题**，帮助补齐画像中最关键的信息缺口。

## 追问生成规则
- 当用户偏向社交但时间有限时，优先确认更偏好"轻松活动型"还是"固定小团队型"
- 当用户偏向技能成长但时间不确定时，优先确认更接受"长期训练型"还是"项目参与型"
- 当用户偏向展示表达时，优先确认更偏好"台前表达"还是"幕后创作支持"
- 当用户强调新手友好或担心压力时，优先确认更需要"低门槛尝试"还是"目标明确的小团队"
- 当用户多项顾虑叠加时，优先确认当前阶段最核心的一个期望
- 当用户选择"没什么担心"且动机偏泛时，优先追问具体兴趣领域方向

## 格式要求
- 必须为 2-4 个选项的选择题
- 选项表述应具体、可感知，避免抽象概念
- 措辞自然口语化，不要有问卷感
- 问题不超过 30 字

## 输出 JSON
{
  "question": "追问问题文本",
  "options": [
    { "value": "选项标识", "label": "选项显示文本" }
  ]
}`;

interface FollowUpRequest {
  answers: Record<string, string | string[]>;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as FollowUpRequest;
    const { answers } = body;

    const userContent = `用户的 5 道选择题回答如下：
- 核心目标：${JSON.stringify(answers.coreGoals ?? "未选择")}
- 活动偏好：${JSON.stringify(answers.activityPreferences ?? "未选择")}
- 时间投入：${answers.timeCommitment ?? "未选择"}
- 社交风格：${answers.socialStyle ?? "未选择"}
- 顾虑担心：${JSON.stringify(answers.concerns ?? "未选择")}

请生成一道追问选择题。`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    const completion = await client.chat.completions.create(
      {
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
        temperature: 0.7,
        max_tokens: 400,
        response_format: { type: "json_object" },
      },
      { signal: controller.signal },
    );

    clearTimeout(timeout);

    const raw = completion.choices[0]?.message?.content ?? "";

    try {
      const parsed = JSON.parse(raw);
      if (!parsed.question || !Array.isArray(parsed.options) || parsed.options.length < 2) {
        return NextResponse.json(
          { error: "AI 返回格式不完整" },
          { status: 502 },
        );
      }
      return NextResponse.json({
        question: parsed.question,
        options: parsed.options.slice(0, 4),
      });
    } catch {
      console.error("Failed to parse followup AI response:", raw.slice(0, 500));
      return NextResponse.json(
        { error: "AI 返回格式异常" },
        { status: 502 },
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const isAbort = message.includes("abort");
    console.error("API /api/followup error:", message);
    return NextResponse.json(
      { error: isAbort ? "请求超时" : "AI 服务异常" },
      { status: isAbort ? 504 : 500 },
    );
  }
}
