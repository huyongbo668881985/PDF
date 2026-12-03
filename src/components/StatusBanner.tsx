export function StatusBanner({
  error,
  doneMsg,
}: {
  error: string | null;
  doneMsg: string | null;
}) {
  return (
    <>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}
      {doneMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {doneMsg}
        </div>
      )}
    </>
  );
}
