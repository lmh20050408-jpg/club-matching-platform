import Link from "next/link";

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-6">
      {/* decorative blobs */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-indigo-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-[400px] w-[400px] rounded-full bg-purple-200/40 blur-3xl" />

      <div className="relative z-10 flex max-w-lg flex-col items-center text-center">
        <span className="mb-4 inline-block rounded-full bg-indigo-100 px-4 py-1.5 text-sm font-medium text-indigo-700">
          2026 秋季招新季
        </span>

        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
          找到最适合你的
          <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            社团
          </span>
        </h1>

        <p className="mt-4 text-lg leading-relaxed text-gray-500">
          只需 1 分钟，AI 帮你从 100+ 社团中精准匹配，
          <br className="hidden sm:block" />
          不再迷茫、不再踩坑。
        </p>

        <div className="mt-10 flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/onboarding"
            className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-indigo-200/50 transition-all hover:shadow-xl hover:shadow-indigo-300/50 hover:-translate-y-0.5 sm:w-auto"
          >
            <span className="text-xl transition-transform group-hover:scale-110">
              ✦
            </span>
            开始 AI 匹配
          </Link>

          <Link
            href="/square"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white/80 px-8 py-4 text-lg font-semibold text-gray-700 backdrop-blur transition-all hover:border-indigo-200 hover:bg-indigo-50/50 hover:-translate-y-0.5 sm:w-auto"
          >
            进入社团广场
          </Link>
        </div>

        <p className="mt-6 text-sm text-gray-400">
          已有 1,200+ 名新生完成匹配
        </p>
      </div>
    </main>
  );
}
