// Shown inside the dashboard while a page loads its data, so the menu and top bar stay in place.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="h-7 w-56 animate-pulse rounded bg-line" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded bg-line/70" />
        ))}
      </div>
      <div className="mt-6 h-64 animate-pulse rounded bg-line/50" />
    </div>
  );
}
