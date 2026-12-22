import CardGridSkeleton from "@/components/skeletons/CardGridSkeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" role="status" aria-busy="true">
      <div className="skeleton h-9 w-64" />
      <div className="skeleton mt-3 h-4 w-96 max-w-full" />
      <div className="mt-6 flex gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-10 w-24 rounded-full" />)}</div>
      <div className="mt-10"><CardGridSkeleton /></div>
    </div>
  );
}
