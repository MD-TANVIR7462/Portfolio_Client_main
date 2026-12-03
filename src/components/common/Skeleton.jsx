import React from 'react';

export const Skeleton = ({ className = '', count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`animate-pulse bg-slate-200/90 dark:bg-slate-800/90 rounded-xl ${className}`}
        />
      ))}
    </>
  );
};

/**
 * High-fidelity card skeleton matching ProjectCard layout (grid or horizontal list).
 */
export const ProjectCardSkeleton = ({ count = 3, variant = 'grid' }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, index) =>
        variant === 'list' ? (
          <div
            key={index}
            className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 p-5 sm:p-6 flex flex-col md:flex-row gap-6 shadow-sm"
          >
            <Skeleton className="w-full md:w-72 lg:w-80 aspect-video rounded-2xl shrink-0" />
            <div className="flex-1 flex flex-col justify-between gap-4 py-1">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-20 rounded-lg" />
                  <Skeleton className="h-5 w-16 rounded-lg" />
                </div>
                <Skeleton className="h-6 w-2/3 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-full rounded-md" />
                  <Skeleton className="h-3.5 w-5/6 rounded-md" />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Skeleton className="h-6 w-16 rounded-lg" />
                  <Skeleton className="h-6 w-20 rounded-lg" />
                  <Skeleton className="h-6 w-14 rounded-lg" />
                  <Skeleton className="h-6 w-16 rounded-lg" />
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <Skeleton className="h-4 w-28 rounded-md" />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-8 rounded-xl" />
                  <Skeleton className="h-8 w-8 rounded-xl" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            key={index}
            className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 shadow-sm flex flex-col justify-between overflow-hidden"
          >
            <div className="p-6">
              {/* Thumbnail Placeholder */}
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-200/80 dark:bg-slate-800/80 animate-pulse mb-6">
                <div className="absolute top-3 left-3 flex gap-2">
                  <div className="h-5 w-20 rounded-xl bg-slate-300/80 dark:bg-slate-700/80" />
                  <div className="h-5 w-16 rounded-xl bg-slate-300/60 dark:bg-slate-700/60" />
                </div>
                <div className="absolute bottom-3 left-3 h-5 w-24 rounded-xl bg-slate-300/70 dark:bg-slate-700/70" />
                <div className="absolute bottom-3 right-3 h-7 w-14 rounded-xl bg-slate-300/80 dark:bg-slate-700/80" />
              </div>

              {/* Title Placeholder */}
              <Skeleton className="h-6 w-3/4 rounded-lg mb-3" />

              {/* Description Placeholder */}
              <div className="space-y-2 mb-6">
                <Skeleton className="h-3.5 w-full rounded-md" />
                <Skeleton className="h-3.5 w-4/5 rounded-md" />
              </div>

              {/* Tech Stack Pills Placeholder */}
              <div className="flex flex-wrap gap-1.5">
                <Skeleton className="h-6 w-14 rounded-lg" />
                <Skeleton className="h-6 w-20 rounded-lg" />
                <Skeleton className="h-6 w-16 rounded-lg" />
                <Skeleton className="h-6 w-12 rounded-lg" />
              </div>
            </div>

            {/* Footer Placeholder */}
            <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <Skeleton className="h-4 w-28 rounded-md" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-8 w-8 rounded-xl" />
                <Skeleton className="h-8 w-8 rounded-xl" />
              </div>
            </div>
          </div>
        )
      )}
    </>
  );
};
