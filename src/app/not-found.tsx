import Link from "next/link";
import "./globals.css";

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center text-slate-900 antialiased">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Page Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/en"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            English Home
          </Link>
          <Link
            href="/zh"
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-600"
          >
            中文首页
          </Link>
        </div>
      </body>
    </html>
  );
}
