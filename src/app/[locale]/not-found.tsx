import Link from "next/link";

export default function LocaleNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
        Page Not Found / 页面不存在
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Please return to the home page to access all PDF tools.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/en"
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          English Tools
        </Link>
        <Link
          href="/zh"
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-600"
        >
          中文工具首页
        </Link>
      </div>
    </div>
  );
}
