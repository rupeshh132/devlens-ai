import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Shared grid of card skeletons (Syllabus, Smart PYQs, Courses, Tests, Pricing). */
export function CardsGridSkeleton({
  count = 6,
  columns = 3,
  withHeader = true,
  className,
}: {
  count?: number;
  columns?: 2 | 3 | 4;
  withHeader?: boolean;
  className?: string;
}) {
  const gridCols =
    columns === 2
      ? "grid-cols-1 md:grid-cols-2"
      : columns === 4
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className={cn("space-y-6 w-full", className)} role="status" aria-label="Loading content">
      {withHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5 max-w-md w-full">
            <Skeleton className="h-3.5 w-28 rounded-full" />
            <Skeleton className="h-8 w-64 rounded-xl" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
        </div>
      )}

      <div className={cn("grid gap-5", gridCols)}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-3xl bg-white border border-[#DCE5EC] p-5 space-y-4 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-3/4 rounded-lg" />
              <Skeleton className="h-3.5 w-full rounded-md" />
              <Skeleton className="h-3.5 w-5/6 rounded-md" />
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Workspace / Dashboard skeleton (Study Plan, Developer Dashboard, Leaderboard, Skill Gap, Resume). */
export function DashboardWorkspaceSkeleton({
  statCount = 4,
  withShell = false,
  className,
}: {
  statCount?: number;
  withShell?: boolean;
  className?: string;
}) {
  const inner = (
    <div className={cn("space-y-6 w-full", className)} role="status" aria-label="Loading workspace">
      {/* Top banner / header */}
      <div className="rounded-3xl bg-white border border-[#DCE5EC] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <Skeleton className="h-3.5 w-32 rounded-full" />
          <Skeleton className="h-8 w-72 max-w-full rounded-xl" />
          <Skeleton className="h-4 w-96 max-w-full rounded-md" />
        </div>
        <div className="flex gap-3">
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      {/* Stat KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: statCount }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-white border border-[#DCE5EC] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-24 rounded-lg" />
            <Skeleton className="h-3 w-28 rounded-md" />
          </div>
        ))}
      </div>

      {/* 12-Col asymmetric workspace cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-3xl bg-white border border-[#DCE5EC] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-48 rounded-lg" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
          <div className="space-y-3 pt-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-100 p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 flex-1">
                  <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-2/3 rounded-md" />
                    <Skeleton className="h-3 w-1/2 rounded-md" />
                  </div>
                </div>
                <Skeleton className="h-8 w-20 rounded-xl shrink-0" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-3xl bg-white border border-[#DCE5EC] p-6 space-y-4">
          <Skeleton className="h-6 w-40 rounded-lg" />
          <Skeleton className="h-36 w-full rounded-2xl" />
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-4 w-5/6 rounded-md" />
            <Skeleton className="h-10 w-full rounded-xl mt-2" />
          </div>
        </div>
      </div>
    </div>
  );

  if (!withShell) return inner;

  return (
    <div className="min-h-screen bg-[#F4F7FA] p-4 sm:p-6 lg:p-8">
      <div className="max-w-screen-xl mx-auto">{inner}</div>
    </div>
  );
}

/** Detail / Study Studio / Player Skeleton (Topic Study, Course Player, Active Test, Certificate). */
export function DetailStudySkeleton({
  fullscreen = false,
  className,
}: {
  fullscreen?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        fullscreen ? "min-h-screen bg-[#F4F7FA] p-4 sm:p-6 lg:p-8" : "w-full",
        className
      )}
      role="status"
      aria-label="Loading study view"
    >
      <div className={cn("space-y-5", fullscreen && "max-w-screen-xl mx-auto")}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-52 rounded-lg" />
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <Skeleton className="h-64 sm:h-80 w-full rounded-3xl" />
            <div className="rounded-3xl bg-white border border-[#DCE5EC] p-6 space-y-3">
              <Skeleton className="h-6 w-2/3 rounded-lg" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-11/12 rounded-md" />
              <Skeleton className="h-4 w-4/5 rounded-md" />
            </div>
          </div>

          <div className="lg:col-span-4 rounded-3xl bg-white border border-[#DCE5EC] p-5 space-y-3">
            <Skeleton className="h-5 w-36 rounded-lg mb-2" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100">
                <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-3.5 w-3/4 rounded-md" />
                  <Skeleton className="h-3 w-1/2 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Public Marketing / Route-Chunk Suspense Skeleton (matches Top Navbar + Editorial Hero). */
export function PublicRouteSkeleton() {
  return (
    <div className="min-h-screen bg-[#FBF9F5]" role="status" aria-label="Loading page">
      {/* Top Navbar Placeholder */}
      <div className="h-16 bg-white border-b border-[#E6E3DC] px-4 sm:px-6 flex items-center justify-between max-w-screen-2xl mx-auto">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-lg" />
        </div>
        <div className="hidden lg:flex items-center gap-3">
          <Skeleton className="h-9 w-72 rounded-full" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>

      {/* Hero + Cards Skeleton */}
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <Skeleton className="h-8 w-64 rounded-full" />
            <Skeleton className="h-12 w-full max-w-lg rounded-2xl" />
            <Skeleton className="h-12 w-4/5 max-w-md rounded-2xl" />
            <Skeleton className="h-4 w-full max-w-md rounded-md" />
            <Skeleton className="h-4 w-5/6 max-w-sm rounded-md" />
            <div className="flex gap-3 pt-2">
              <Skeleton className="h-11 w-40 rounded-full" />
              <Skeleton className="h-11 w-36 rounded-full" />
            </div>
          </div>
          <div className="lg:col-span-6">
            <Skeleton className="h-80 w-full rounded-3xl" />
          </div>
        </div>

        <CardsGridSkeleton count={3} columns={3} withHeader={false} />
      </div>
    </div>
  );
}

/** PrepLens Learn Route Suspense Skeleton. */
export function LearnRouteSkeleton({ fullscreen = false }: { fullscreen?: boolean }) {
  if (fullscreen) {
    return <DetailStudySkeleton fullscreen />;
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" role="status" aria-label="Loading PrepLens Learn">
      <div className="space-y-6">
        <div className="rounded-3xl bg-white border border-[#DCE5EC] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <Skeleton className="h-3.5 w-32 rounded-full" />
            <Skeleton className="h-7 w-64 rounded-xl" />
          </div>
          <Skeleton className="h-10 w-36 rounded-full" />
        </div>
        <CardsGridSkeleton count={6} columns={3} withHeader={false} />
      </div>
    </div>
  );
}
