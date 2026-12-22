export default function Loading() {
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_320px]" role="status" aria-busy="true">
      <div>
        <div className="skeleton h-10 w-72" />
        <div className="skeleton mt-3 h-4 w-96 max-w-full" />
        <div className="card mt-6 grid gap-5 p-6 sm:grid-cols-2">
          <div className="skeleton h-11" />
          <div className="skeleton h-11" />
          <div className="skeleton h-12 w-40 rounded-full" />
        </div>
      </div>
      <div className="card space-y-4 p-5 lg:mt-[6rem]">
        <div className="skeleton h-6 w-32" />
        <div className="skeleton h-12" />
        <div className="skeleton h-12" />
      </div>
    </div>
  );
}
