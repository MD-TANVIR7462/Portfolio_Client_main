import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiLayers, FiArrowRight, FiActivity } from 'react-icons/fi';
import { useGetProjectsQuery, useGetSettingsQuery } from '@/redux/api/apiSlice';
import { ProjectCardSkeleton } from '../common/Skeleton';
import { ErrorState, EmptyState } from '../common/FeedbackStates';
import { ProjectCard } from '../common/ProjectCard';

const DEFAULT_PROJECT_CATEGORIES = ['Full Stack', 'Frontend', 'Backend'];

export const Projects = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data: settingsData } = useGetSettingsQuery();
  const projectsTabsVisibility = settingsData?.data?.projectsTabsVisibility || {};

  // Query all active featured & ongoing projects in curated display order
  const { data: allFeaturedData } = useGetProjectsQuery({
    featured: 'true',
    sortBy: 'order',
    sortOrder: 'asc',
    limit: 100,
  });
  const {
    data: allOngoingData,
    isLoading: isOngoingLoading,
  } = useGetProjectsQuery({
    status: 'ongoing',
    sortBy: 'order',
    sortOrder: 'asc',
    limit: 50,
  });
  const { data: totalProjectsData } = useGetProjectsQuery({ limit: 1 });
  const totalAllProjects = totalProjectsData?.data?.pagination?.total || 0;

  const ongoingProjects = useMemo(() => {
    const list = allOngoingData?.data?.projects || [];
    return list.filter((p) => !p.category || projectsTabsVisibility[p.category] !== false);
  }, [allOngoingData, projectsTabsVisibility]);

  // Ongoing projects that are not already included in the Featured showcase above
  const nonFeaturedOngoing = useMemo(
    () => ongoingProjects.filter((p) => !p.featured),
    [ongoingProjects]
  );

  // Compute available categories from featured projects + visible dashboard tabs + Ongoing tab
  const availableCategories = useMemo(() => {
    const list = allFeaturedData?.data?.projects || [];
    const discoveredCats = list.map((p) => p.category).filter(Boolean);
    const combined = Array.from(new Set([...DEFAULT_PROJECT_CATEGORIES, ...discoveredCats]));
    const visible = combined.filter(
      (cat) =>
        projectsTabsVisibility[cat] !== false &&
        (list.length === 0 || list.some((p) => p.category?.toLowerCase() === cat.toLowerCase()))
    );
    const tabs = ['All', ...visible];
    if (ongoingProjects.length > 0) {
      tabs.push('Ongoing');
    }
    return tabs;
  }, [allFeaturedData, projectsTabsVisibility, ongoingProjects]);

  const isOngoingTab = selectedCategory === 'Ongoing';

  const { data: projectsData, isLoading, isFetching, isError, refetch } = useGetProjectsQuery(
    {
      featured: 'true',
      category:
        selectedCategory === 'All' || isOngoingTab ? undefined : selectedCategory,
      sortBy: 'order',
      sortOrder: 'asc',
      limit: 12,
    },
    { skip: isOngoingTab }
  );

  const rawProjects = projectsData?.data?.projects || [];
  const featuredProjects = rawProjects.filter(
    (p) => p.featured === true && (!p.category || projectsTabsVisibility[p.category] !== false)
  );

  const displayedProjects = isOngoingTab ? ongoingProjects : featuredProjects;
  const showSkeletons = isOngoingTab ? isOngoingLoading : isLoading || isFetching;

  return (
    <section id="projects" className="py-32 relative overflow-hidden">
      {/* Background Ambience & Gradient Orbs */}
      <div className="absolute top-1/4 right-1/4 w-[600px] h-[600px] bg-gradient-to-tr from-teal-500/10 via-emerald-500/5 to-transparent blur-[150px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-gradient-to-br from-cyan-500/10 via-teal-500/5 to-transparent blur-[140px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header - Centered Aesthetic */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/80 text-teal-700 dark:text-teal-300 text-[11px] font-mono font-bold mb-3 uppercase tracking-wider shadow-xs">
            <FiLayers className="w-3.5 h-3.5" />
            {settingsData?.data?.sectionHeaders?.projects?.badge || 'Production Software & Enterprise Systems'}
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
            {settingsData?.data?.sectionHeaders?.projects?.title || 'Featured Architectural Highlights'}
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {settingsData?.data?.sectionHeaders?.projects?.subtitle ||
              'Explore enterprise property management portals, agency platforms with live administrative dashboards, and full-stack e-commerce storefronts.'}
          </p>
        </div>

        {/* Dynamic Category & Ongoing Pills */}
        {availableCategories.length > 1 && (
          <div className="flex flex-wrap items-center justify-center p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-inner max-w-fit mx-auto mb-16 gap-1">
            {availableCategories.map((cat) => {
              const isActive = selectedCategory === cat;
              const isOngoingPill = cat === 'Ongoing';
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-mono font-bold transition-all duration-200 cursor-pointer select-none ${
                    isActive
                      ? 'text-white shadow-md shadow-teal-500/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeProjectTab"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {isOngoingPill && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                          isActive ? 'bg-white' : 'bg-emerald-500'
                        }`}
                      />
                    )}
                    <span>{cat}</span>
                    {isOngoingPill && (
                      <span className="opacity-80 text-[10px]">({ongoingProjects.length})</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Featured Projects (or Ongoing Filter) Grid */}
        {showSkeletons ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <ProjectCardSkeleton count={3} />
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} message="Failed to load featured projects." />
        ) : displayedProjects.length === 0 && (selectedCategory !== 'All' || nonFeaturedOngoing.length === 0) ? (
          <EmptyState
            title="No featured projects yet"
            description="Mark projects as Featured in the dashboard or explore the full project archive below."
          />
        ) : (
          <div className="space-y-16">
            {displayedProjects.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {displayedProjects.map((project, index) => (
                  <ProjectCard key={project._id} project={project} index={index} />
                ))}
              </div>
            )}

            {/* Dedicated Ongoing Builds Spotlight when viewing "All" */}
            {selectedCategory === 'All' && nonFeaturedOngoing.length > 0 && (
              <div className="pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-7 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
                      <FiActivity className="w-4 h-4 animate-pulse" />
                    </span>
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                        Currently Building — Ongoing Projects
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          {nonFeaturedOngoing.length} Active
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Live client work and engineering systems currently in active development.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {nonFeaturedOngoing.map((project, index) => (
                    <ProjectCard key={project._id} project={project} index={index} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Explore All Projects CTA */}
        <div className="mt-14 flex justify-center">
          <Link
            to="/projects"
            className="group inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-teal-500/50 dark:hover:border-teal-500/50 text-slate-900 dark:text-white font-bold text-xs uppercase tracking-wider hover:scale-[1.02] active:scale-[0.98] transition-all shadow-sm"
          >
            <FiLayers className="w-4 h-4 text-teal-500" />
            <span>
              View All Projects{totalAllProjects > 0 ? ` (${totalAllProjects})` : ''}
            </span>
            <FiArrowRight className="w-4 h-4 text-teal-500 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Projects;
