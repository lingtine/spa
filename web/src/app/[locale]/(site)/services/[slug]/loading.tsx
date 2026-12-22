export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8" role="status" aria-busy="true">
      <div className="skeleton h-4 w-56" />
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="skeleton aspect-[4/3] rounded-3xl" />
        <div className="space-y-4">
          <div className="skeleton h-6 w-24 rounded-full" />
          <div className="skeleton h-10 w-4/5" />
          <div className="skeleton h-8 w-1/2" />
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-12 w-48 rounded-full" />
        </div>
      </div>
    </div>
  );
}
