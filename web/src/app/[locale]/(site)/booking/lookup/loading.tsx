export default function Loading() {
  return (
    <div className="mx-auto max-w-xl px-4 py-10" role="status" aria-busy="true">
      <div className="skeleton h-9 w-64" />
      <div className="card mt-6 space-y-4 p-6">
        <div className="skeleton h-11 w-full" />
        <div className="skeleton h-11 w-full" />
        <div className="skeleton h-11 w-40 rounded-full" />
      </div>
    </div>
  );
}
