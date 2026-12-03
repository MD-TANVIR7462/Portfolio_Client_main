import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FiBookOpen,
  FiClock,
  FiAward,
  FiExternalLink,
  FiArrowUpRight,
  FiUser,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useGetCoursesQuery, useGetSettingsQuery } from '@/redux/api/apiSlice';
import { CourseCardSkeleton } from '../common/Skeleton';
import { ErrorState, EmptyState } from '../common/FeedbackStates';
import { handleImageError } from '../../utils/imageFallback';

export const Courses = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { data: coursesData, isLoading, isFetching, isError, refetch } = useGetCoursesQuery({
    limit: 6,
  });
  const { data: settingsData } = useGetSettingsQuery();

  const courses = coursesData?.data?.courses || [];

  const categories = useMemo(() => {
    const discovered = Array.from(new Set(courses.map((c) => c.category).filter(Boolean)));
    return ['All', ...discovered];
  }, [courses]);

  const filteredCourses =
    selectedCategory === 'All'
      ? courses
      : courses.filter((c) => c.category?.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <section id="courses" className="py-28 relative overflow-hidden bg-slate-50/50 dark:bg-slate-900/30">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[320px] bg-gradient-to-r from-teal-500/10 via-emerald-500/5 to-cyan-500/10 blur-[130px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/80 text-teal-700 dark:text-teal-300 text-[11px] font-mono font-bold mb-3 uppercase tracking-wider shadow-xs">
            <FiBookOpen className="w-3.5 h-3.5" />
            {settingsData?.data?.sectionHeaders?.courses?.badge || 'Specialized Learning & Certifications'}
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
            {settingsData?.data?.sectionHeaders?.courses?.title || 'Courses & Professional Accreditations'}
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {settingsData?.data?.sectionHeaders?.courses?.subtitle ||
              'Rigorous masterclasses, deep-dive courses, and verified developer certifications completed.'}
          </p>
        </div>

        {/* Category Filter Tabs (only shown when > 1 category exists) */}
        {categories.length > 2 && (
          <div className="flex flex-wrap items-center justify-center p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-inner max-w-fit mx-auto mb-14 gap-1">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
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
                      layoutId="activeCourseTab"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        )}

        {isLoading || isFetching ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <CourseCardSkeleton count={3} />
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} message="Failed to load course credentials." />
        ) : filteredCourses.length === 0 ? (
          <EmptyState
            title="No courses listed"
            description="Professional course accreditations will appear here once added."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCourses.map((course, idx) => (
              <motion.article
                key={course._id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(idx * 0.08, 0.3), duration: 0.45 }}
                className="group relative rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 hover:border-teal-500/50 dark:hover:border-teal-500/50 shadow-sm hover:shadow-2xl hover:shadow-teal-500/10 hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between overflow-hidden"
              >
                {/* Top hover accent bar */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-400 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10" />
                <div className="absolute inset-0 bg-gradient-to-b from-teal-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                <div className="p-6">
                  {/* Visual Frame */}
                  <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-950 mb-5 shadow-md border border-slate-200/50 dark:border-slate-800">
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      onError={handleImageError}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent pointer-events-none" />

                    {/* Top Platform & Level Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-xl text-[10px] font-mono font-bold bg-slate-950/90 text-teal-300 backdrop-blur-md border border-teal-500/30 shadow-xs">
                        {course.platform}
                      </span>
                      <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-200 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
                        {course.level}
                      </span>
                    </div>

                    {/* Bottom Status & Duration */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold backdrop-blur-md border ${
                          course.status === 'completed'
                            ? 'bg-emerald-950/85 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-950/85 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            course.status === 'completed' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                          }`}
                        />
                        {course.status === 'completed'
                          ? 'Completed'
                          : course.status === 'in-progress'
                          ? 'In Progress'
                          : 'Upcoming'}
                      </span>

                      {course.duration && (
                        <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-semibold bg-slate-950/85 text-slate-200 backdrop-blur-md border border-slate-800 flex items-center gap-1.5">
                          <FiClock className="w-3 h-3 text-teal-400" />
                          {course.duration}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Instructor Metadata */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-teal-600 dark:text-teal-400 truncate">
                      <FiUser className="w-3 h-3 shrink-0" />
                      {course.instructor}
                    </span>
                    {course.category && (
                      <span className="text-[10px] font-mono text-slate-400 truncate">
                        {course.category}
                      </span>
                    )}
                  </div>

                  {/* Course Title */}
                  <Link to={`/courses/${course.slug}`} className="block group/link">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white group-hover/link:text-teal-600 dark:group-hover/link:text-teal-400 transition-colors line-clamp-2 mb-2.5 tracking-tight leading-snug">
                      {course.title}
                    </h3>
                  </Link>

                  {/* Summary */}
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-5">
                    {course.description}
                  </p>

                  {/* Skills Covered Pills */}
                  {Array.isArray(course.skillsCovered) && course.skillsCovered.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {course.skillsCovered.slice(0, 4).map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
                        >
                          {skill}
                        </span>
                      ))}
                      {course.skillsCovered.length > 4 && (
                        <span className="px-2 py-1 rounded-lg text-[10px] font-mono text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                          +{course.skillsCovered.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <Link
                    to={`/courses/${course.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-teal-600 dark:text-teal-400 hover:text-teal-500 transition-colors"
                  >
                    <span>Course Details</span>
                    <FiArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>

                  <div className="flex items-center gap-2">
                    {course.certificateUrl && (
                      <a
                        href={course.certificateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-bold hover:scale-105 transition-transform"
                        title="View Verified Certificate"
                      >
                        <FiAward className="w-3.5 h-3.5 text-amber-500" />
                        Certificate
                      </a>
                    )}
                    {course.courseUrl && (
                      <a
                        href={course.courseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                        title="Open Course Page"
                      >
                        <FiExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Courses;
