export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8" role="status" aria-busy="true">
      <div className="flex gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-2 flex-1 rounded-full" />)}</div>
      <div className="skeleton mt-8 h-8 w-60" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-20" />)}</div>
    </div>
  );
}
