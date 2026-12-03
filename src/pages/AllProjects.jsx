import React, { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
  FiLayers,
  FiSearch,
  FiStar,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiGrid,
  FiList,
  FiRefreshCw,
  FiCode,
} from 'react-icons/fi';
import { useDebounce } from 'use-debounce';
import { useGetProjectsQuery, useGetSettingsQuery } from '@/redux/api/apiSlice';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { ScrollToTop } from '../components/common/ScrollToTop';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { Skeleton, ProjectCardSkeleton } from '../components/common/Skeleton';
import { ErrorState, EmptyState } from '../components/common/FeedbackStates';
import { ProjectCard } from '../components/common/ProjectCard';

const DEFAULT_PROJECT_CATEGORIES = ['Full Stack', 'Frontend', 'Backend'];

export const AllProjects = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch] = useDebounce(searchTerm, 300);
  const [sortOption, setSortOption] = useState('order_asc');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const limit = 9;

  const { data: settingsData } = useGetSettingsQuery();
  const projectsTabsVisibility = settingsData?.data?.projectsTabsVisibility || {};

  // Discover all active categories and summary metrics
  const { data: catalogMetaData, isLoading: isCatalogLoading } = useGetProjectsQuery({ limit: 100 });
  const { availableCategories, totalCatalogCount, featuredCatalogCount, ongoingCatalogCount, uniqueTechCount } =
    useMemo(() => {
      const list = catalogMetaData?.data?.projects || [];
      const discoveredCats = list.map((p) => p.category).filter(Boolean);
      const combined = Array.from(new Set([...DEFAULT_PROJECT_CATEGORIES, ...discoveredCats]));
      const visible = combined.filter((cat) => projectsTabsVisibility[cat] !== false);
      const featuredCount = list.filter((p) => p.featured).length;
      const ongoingCount = list.filter((p) => p.status === 'ongoing').length;
      const techSet = new Set(list.flatMap((p) => p.techStack || []));
      return {
        availableCategories: ['All', ...visible],
        totalCatalogCount: catalogMetaData?.data?.pagination?.total || list.length,
        featuredCatalogCount: featuredCount,
        ongoingCatalogCount: ongoingCount,
        uniqueTechCount: techSet.size,
      };
    }, [catalogMetaData, projectsTabsVisibility]);

  const [sortBy, sortOrder] = sortOption.split('_');

  const {
    data: projectsData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetProjectsQuery({
    category: selectedCategory === 'All' ? undefined : selectedCategory,
    featured: featuredOnly ? 'true' : undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    search: debouncedSearch.trim() || undefined,
    sortBy,
    sortOrder,
    page,
    limit,
  });

  const rawProjects = projectsData?.data?.projects || [];
  const pagination = projectsData?.data?.pagination || { total: 0, page: 1, pages: 1, limit };
  const projects = rawProjects.filter(
    (p) => !p.category || projectsTabsVisibility[p.category] !== false
  );

  const hasActiveFilters =
    selectedCategory !== 'All' || featuredOnly || statusFilter !== 'all' || searchTerm.trim().length > 0;

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setFeaturedOnly(false);
    setStatusFilter('all');
    setSearchTerm('');
    setSortOption('order_asc');
    setPage(1);
  };

  const showSkeletons = isLoading || isFetching;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors selection:bg-teal-500 selection:text-white">
      <Helmet>
        <title>All Projects | {settingsData?.data?.siteTitle || 'Portfolio Archive'}</title>
        <meta
          name="description"
          content="Browse the complete archive of full-stack web applications, enterprise portals, frontend architectures, and backend APIs."
        />
      </Helmet>

      <Navbar />

      <main className="flex-1 pt-28 sm:pt-32 pb-24 relative overflow-hidden">
        {/* Background Matrix & Radial Ambience */}
        <div className="absolute inset-x-0 top-0 h-[520px] bg-grid-pattern opacity-60 pointer-events-none" />
        <div className="absolute top-16 right-1/4 w-[550px] h-[550px] bg-gradient-to-tr from-teal-500/15 via-emerald-500/5 to-transparent blur-[150px] pointer-events-none rounded-full" />
        <div className="absolute bottom-20 left-10 w-[450px] h-[450px] bg-gradient-to-br from-cyan-500/10 via-teal-500/5 to-transparent blur-[140px] pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <Breadcrumbs items={[{ label: 'All Projects' }]} />

          {/* Executive Hero Header + Metrics Strip */}
          <div className="rounded-3xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-10 mb-10 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/80 text-teal-700 dark:text-teal-300 text-[11px] font-mono font-bold mb-4 uppercase tracking-wider shadow-xs">
                  <FiLayers className="w-3.5 h-3.5" />
                  Engineering Portfolio Archive
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                  All Production Projects & Case Studies
                </h1>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Explore full-stack enterprise systems, scalable REST APIs, real-time dashboards, and frontend interfaces — complete with live deployments and architecture breakdowns.
                </p>
              </div>

              {/* Quick Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 shrink-0">
                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
                    Total Builds
                  </span>
                  {isCatalogLoading ? (
                    <Skeleton className="h-6 w-10 rounded-md" />
                  ) : (
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                      {totalCatalogCount}
                    </span>
                  )}
                </div>

                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                    <FiStar className="w-3 h-3 text-amber-500" />
                    Featured
                  </span>
                  {isCatalogLoading ? (
                    <Skeleton className="h-6 w-10 rounded-md" />
                  ) : (
                    <span className="text-lg sm:text-xl font-black text-teal-600 dark:text-teal-400 font-mono">
                      {featuredCatalogCount}
                    </span>
                  )}
                </div>

                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Ongoing
                  </span>
                  {isCatalogLoading ? (
                    <Skeleton className="h-6 w-10 rounded-md" />
                  ) : (
                    <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {ongoingCatalogCount}
                    </span>
                  )}
                </div>

                <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                    <FiCode className="w-3 h-3 text-cyan-500" />
                    Technologies
                  </span>
                  {isCatalogLoading ? (
                    <Skeleton className="h-6 w-10 rounded-md" />
                  ) : (
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                      {uniqueTechCount}+
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Search, Filter & View Controls Toolbar */}
          <div className="mb-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800/80 shadow-sm backdrop-blur-md">
            <div className="relative flex-1">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Search projects by title, tech stack (e.g. React, MongoDB), or keyword..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <FiX className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setFeaturedOnly((prev) => !prev);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                  featuredOnly
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <FiStar className={`w-3.5 h-3.5 ${featuredOnly ? 'fill-amber-500 text-amber-500' : ''}`} />
                Featured Only
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter((prev) => (prev === 'ongoing' ? 'all' : 'ongoing'));
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                  statusFilter === 'ongoing'
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Ongoing
              </button>

              <select
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort projects"
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="order_asc">Curated Order</option>
                <option value="createdAt_desc">Newest First</option>
                <option value="createdAt_asc">Oldest First</option>
                <option value="title_asc">Title (A–Z)</option>
              </select>

              {/* View Mode Switcher */}
              <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                  aria-label="Grid View"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <FiGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title="List View"
                  aria-label="List View"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  <FiList className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Category Tabs */}
          {isCatalogLoading ? (
            <div className="flex justify-center mb-10">
              <Skeleton className="h-12 w-80 rounded-2xl" />
            </div>
          ) : (
            availableCategories.length > 1 && (
              <div className="flex flex-wrap items-center justify-center p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-inner max-w-fit mx-auto mb-10 gap-1">
                {availableCategories.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-mono font-bold transition-all duration-200 cursor-pointer select-none ${
                        isActive
                          ? 'text-white shadow-md shadow-teal-500/20'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="allProjectsCategoryTab"
                          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            )
          )}

          {/* Results Summary & Reset Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs font-mono text-slate-500 dark:text-slate-400">
            {showSkeletons ? (
              <Skeleton className="h-4 w-44 rounded-md" />
            ) : !isError ? (
              <span>
                Showing <strong className="text-slate-900 dark:text-white">{projects.length}</strong> of{' '}
                <strong className="text-slate-900 dark:text-white">{pagination.total}</strong> projects
              </span>
            ) : (
              <span />
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 hover:bg-teal-500/15 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 font-semibold transition-colors cursor-pointer"
              >
                <FiRefreshCw className="w-3 h-3" />
                Reset Filters
              </button>
            )}
          </div>

          {/* Projects Display with High-Fidelity Skeleton Loading */}
          {showSkeletons ? (
            <div
              className={
                viewMode === 'list'
                  ? 'space-y-6'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'
              }
            >
              <ProjectCardSkeleton count={6} variant={viewMode} />
            </div>
          ) : isError ? (
            <ErrorState onRetry={refetch} message="Failed to load projects." />
          ) : projects.length === 0 ? (
            <div className="space-y-4">
              <EmptyState
                title="No matching projects found"
                description="No projects match your current search query or filter selection."
              />
              {hasActiveFilters && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-mono font-bold transition-colors cursor-pointer shadow-sm"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    Reset All Filters
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              className={
                viewMode === 'list'
                  ? 'space-y-6'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'
              }
            >
              {projects.map((project, index) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  index={index}
                  variant={viewMode}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!showSkeletons && pagination.pages > 1 && (
            <div className="mt-14 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-700 dark:text-slate-300 hover:border-teal-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <FiChevronLeft className="w-4 h-4" />
                Prev
              </button>

              {Array.from({ length: pagination.pages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => {
                    setPage(pageNum);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-9 h-9 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                    page === pageNum
                      ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-teal-500/20'
                      : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-500'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => {
                  setPage((p) => Math.min(pagination.pages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-700 dark:text-slate-300 hover:border-teal-500 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Next
                <FiChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
      <ScrollToTop />
    </div>
  );
};

export default AllProjects;
