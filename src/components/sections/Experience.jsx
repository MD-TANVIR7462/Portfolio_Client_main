import React from 'react';
import { motion } from 'framer-motion';
import {
  FiBriefcase,
  FiCalendar,
  FiMapPin,
  FiExternalLink,
  FiCheckCircle,
  FiLayers,
} from 'react-icons/fi';
import { useGetExperiencesQuery, useGetSettingsQuery } from '@/redux/api/apiSlice';
import { ExperienceCardSkeleton } from '../common/Skeleton';
import { ErrorState, EmptyState } from '../common/FeedbackStates';
import { handleImageError } from '../../utils/imageFallback';

export const Experience = () => {
  const { data: expData, isLoading, isFetching, isError, refetch } = useGetExperiencesQuery();
  const { data: settingsData } = useGetSettingsQuery();
  const experiences = Array.isArray(expData?.data)
    ? expData.data
    : Array.isArray(expData?.data?.experiences)
    ? expData.data.experiences
    : [];

  return (
    <section id="experience" className="py-28 relative overflow-hidden">
      {/* Dynamic Ambient Background Glows */}
      <div className="absolute top-1/3 left-10 w-[500px] h-[500px] bg-gradient-to-tr from-teal-500/10 via-emerald-500/5 to-transparent blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 right-10 w-[450px] h-[450px] bg-gradient-to-br from-cyan-500/10 via-teal-500/5 to-transparent blur-[130px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/80 text-teal-700 dark:text-teal-300 text-[11px] font-mono font-bold mb-3 uppercase tracking-wider shadow-xs">
            <FiBriefcase className="w-3.5 h-3.5" />
            {settingsData?.data?.sectionHeaders?.experience?.badge || 'Verified Career Trajectory'}
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
            {settingsData?.data?.sectionHeaders?.experience?.title || 'Commercial Work Experience'}
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {settingsData?.data?.sectionHeaders?.experience?.subtitle ||
              'Leading engineering architecture, modernizing mission-critical web applications, and delivering production client solutions.'}
          </p>
        </div>

        {isLoading || isFetching ? (
          <ExperienceCardSkeleton count={2} />
        ) : isError ? (
          <ErrorState onRetry={refetch} message="Failed to load experience records." />
        ) : experiences.length === 0 ? (
          <EmptyState title="No experience history" description="Experience records will show here." />
        ) : (
          <div className="relative max-w-5xl mx-auto pl-6 sm:pl-12 space-y-10">
            {/* Vertical Gradient Timeline Spine */}
            <div className="absolute left-2 sm:left-4 top-2 bottom-2 w-0.5 bg-gradient-to-b from-teal-500/80 via-emerald-500/40 to-transparent rounded-full" />

            {experiences.map((exp, index) => (
              <motion.article
                key={exp._id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(index * 0.12, 0.35), duration: 0.5 }}
                className="relative group"
              >
                {/* Glowing Timeline Node */}
                <div className="absolute -left-[23px] sm:-left-[39px] top-8 flex items-center justify-center">
                  {exp.current && (
                    <span className="absolute w-7 h-7 rounded-full bg-teal-500/30 animate-ping" />
                  )}
                  <span
                    className={`relative w-4 h-4 rounded-full border-[3px] border-slate-50 dark:border-slate-950 shadow-md transition-transform group-hover:scale-125 ${
                      exp.current
                        ? 'bg-gradient-to-r from-teal-400 to-emerald-400 shadow-teal-500/50'
                        : 'bg-slate-400 dark:bg-slate-600 group-hover:bg-teal-500'
                    }`}
                  />
                </div>

                {/* Executive Experience Card */}
                <div className="relative rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 p-6 sm:p-8 shadow-sm hover:shadow-2xl hover:shadow-teal-500/10 hover:border-teal-500/50 dark:hover:border-teal-500/50 transition-all duration-300 overflow-hidden">
                  {/* Top hover accent bar */}
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-400 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                  <div className="relative z-10">
                    {/* Top Row: Role & Company + Dates & Location */}
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-start gap-4">
                        {exp.companyLogo ? (
                          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-800 p-1.5 border border-slate-200/80 dark:border-slate-700/80 shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                            <img
                              src={exp.companyLogo}
                              alt={exp.company}
                              onError={handleImageError}
                              className="w-full h-full object-contain rounded-xl"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500/15 to-emerald-500/15 border border-teal-500/30 text-teal-700 dark:text-teal-300 font-black text-xl flex items-center justify-center shrink-0">
                            {exp.company?.charAt(0) || 'C'}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                              {exp.role}
                            </h3>
                            {exp.current && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Current
                              </span>
                            )}
                          </div>

                          <div className="text-sm font-bold text-teal-600 dark:text-teal-400">
                            {exp.companyUrl ? (
                              <a
                                href={exp.companyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline inline-flex items-center gap-1.5 transition-colors group/company"
                              >
                                <span>{exp.company}</span>
                                <FiExternalLink className="w-3.5 h-3.5 opacity-70 group-hover/company:opacity-100" />
                              </a>
                            ) : (
                              <span>{exp.company}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap md:flex-col md:items-end gap-2 text-xs font-mono shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 font-bold text-slate-800 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70">
                          <FiCalendar className="w-3.5 h-3.5 text-teal-500" />
                          {exp.startDate} — {exp.current ? 'Present' : exp.endDate}
                        </span>
                        {exp.location && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/80">
                            <FiMapPin className="w-3 h-3 text-teal-500" />
                            {exp.location}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Role Overview */}
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed my-5">
                      {exp.description}
                    </p>

                    {/* Key Deliverables Inset Box */}
                    {Array.isArray(exp.achievements) && exp.achievements.length > 0 && (
                      <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 p-4 sm:p-5 mb-5">
                        <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                          <FiLayers className="w-3.5 h-3.5 text-teal-500" />
                          Key Deliverables & Engineering Impact
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
                          {exp.achievements.map((achieve, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                            >
                              <FiCheckCircle className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
                              <span>{achieve}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tech Stack Pills */}
                    {Array.isArray(exp.techStack) && exp.techStack.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 mr-1">
                          Stack:
                        </span>
                        {exp.techStack.map((tech, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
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

export default Experience;
