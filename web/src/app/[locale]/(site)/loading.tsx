import CardGridSkeleton from "@/components/skeletons/CardGridSkeleton";

// Shown at once on navigation, so a tap always gets an immediate response.
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" role="status" aria-busy="true">
      <div className="grid items-center gap-10 md:grid-cols-2">
        <div className="space-y-4">
          <div className="skeleton h-3 w-40" />
          <div className="skeleton h-10 w-11/12" />
          <div className="skeleton h-10 w-3/4" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-11 w-40 rounded-full" />
        </div>
        <div className="skeleton aspect-[14/13] rounded-[2rem]" />
      </div>
      <div className="mt-14"><CardGridSkeleton count={3} /></div>
    </div>
  );
}
