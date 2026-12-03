import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FiArrowUpRight,
  FiCode,
  FiDatabase,
  FiCalendar,
  FiStar,
  FiGithub,
} from 'react-icons/fi';
import { handleImageError } from '@/utils/imageFallback';

export const ProjectCard = ({ project, index = 0, variant = 'grid' }) => {
  if (!project) return null;

  const isList = variant === 'list';

  if (isList) {
    return (
      <motion.article
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: Math.min(index * 0.05, 0.25), duration: 0.4 }}
        className="group relative rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 hover:border-teal-500/50 dark:hover:border-teal-500/50 shadow-sm hover:shadow-xl hover:shadow-teal-500/10 transition-all duration-300 p-5 sm:p-6 flex flex-col md:flex-row gap-6 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-teal-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

        {/* Left Thumbnail */}
        <div className="relative w-full md:w-72 lg:w-80 aspect-video rounded-2xl overflow-hidden bg-slate-950 shrink-0 shadow-md border border-slate-200/50 dark:border-slate-800">
          <img
            src={project.thumbnail}
            alt={project.title}
            onError={handleImageError}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold bg-slate-950/90 text-teal-300 backdrop-blur-md border border-teal-500/30">
              {project.category}
            </span>
            {project.featured && (
              <span className="px-2 py-1 rounded-xl text-[10px] font-bold bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 flex items-center gap-1">
                <FiStar className="w-2.5 h-2.5 fill-slate-950" />
                Featured
              </span>
            )}
          </div>

          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-teal-600/90 hover:bg-teal-500 text-white text-[11px] font-mono font-bold backdrop-blur-md transition-all shadow-md"
              title="Open Live Production App"
            >
              <span>Live</span>
              <FiArrowUpRight className="w-3 h-3" />
            </a>
          )}
        </div>

        {/* Right Details */}
        <div className="flex-1 flex flex-col justify-between min-w-0 relative z-10">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                {project.status === 'ongoing' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Ongoing Build
                  </span>
                )}
              </div>
              {(project.startDate || project.endDate) && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
                  <FiCalendar className="w-3 h-3 text-teal-500" />
                  {project.startDate || '2024'} {project.endDate ? `— ${project.endDate}` : ''}
                </span>
              )}
            </div>

            <Link to={`/projects/${project.slug}`} className="block group/link">
              <h3 className="text-xl font-black text-slate-900 dark:text-white group-hover/link:text-teal-600 dark:group-hover/link:text-teal-400 transition-colors line-clamp-1 mb-2 tracking-tight">
                {project.title}
              </h3>
            </Link>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-4">
              {project.description}
            </p>

            {Array.isArray(project.techStack) && project.techStack.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {project.techStack.slice(0, 6).map((tech, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
                  >
                    {tech}
                  </span>
                ))}
                {project.techStack.length > 6 && (
                  <span className="px-2 py-1 rounded-lg text-[10px] font-mono text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                    +{project.techStack.length - 6}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <Link
              to={`/projects/${project.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-teal-600 dark:text-teal-400 hover:text-teal-500 transition-colors"
            >
              <span>View Case Study</span>
              <FiArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>

            <div className="flex items-center gap-1">
              {project.githubClientUrl && (
                <a
                  href={project.githubClientUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                  title="Frontend Client Code"
                >
                  <FiCode className="w-4 h-4 text-teal-500" />
                </a>
              )}
              {project.githubServerUrl && (
                <a
                  href={project.githubServerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                  title="Backend Server Code"
                >
                  <FiDatabase className="w-4 h-4 text-emerald-500" />
                </a>
              )}
              {project.githubUrl && !project.githubClientUrl && !project.githubServerUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                  title="GitHub Repo"
                >
                  <FiGithub className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: Math.min(index * 0.06, 0.3), duration: 0.45 }}
      className="group relative rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 hover:border-teal-500/50 dark:hover:border-teal-500/50 shadow-sm hover:shadow-2xl hover:shadow-teal-500/10 hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between overflow-hidden"
    >
      {/* Top gradient accent line on hover */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 via-emerald-400 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10" />

      {/* Subtle Card Accent Gradient on Hover */}
      <div className="absolute inset-0 bg-gradient-to-b from-teal-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

      <div className="p-6">
        {/* Visual Frame */}
        <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-950 mb-5 group/image shadow-md border border-slate-200/50 dark:border-slate-800">
          <img
            src={project.thumbnail}
            alt={project.title}
            onError={handleImageError}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent pointer-events-none" />

          {/* Category & Status Pills */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-3 py-1 rounded-xl text-[10px] font-mono font-bold bg-slate-950/90 text-teal-300 backdrop-blur-md border border-teal-500/30 shadow-xs">
                {project.category}
              </span>
              {project.status === 'ongoing' && (
                <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-bold bg-emerald-950/90 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Ongoing
                </span>
              )}
            </div>

            {project.featured && (
              <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 flex items-center gap-1 shadow-xs shrink-0">
                <FiStar className="w-3 h-3 fill-slate-950" />
                Featured
              </span>
            )}
          </div>

          {/* Timeline Pill */}
          {(project.startDate || project.endDate) && (
            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-xl text-[10px] font-mono bg-slate-950/85 text-slate-300 backdrop-blur-md border border-slate-800 flex items-center gap-1.5 shadow-xs">
              <FiCalendar className="w-3 h-3 text-teal-400" />
              {project.startDate || '2024'} {project.endDate ? `— ${project.endDate}` : ''}
            </span>
          )}

          {/* Direct Live Preview Action Button */}
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600/90 hover:bg-teal-500 text-white text-xs font-mono font-bold backdrop-blur-md hover:scale-105 transition-all shadow-lg shadow-teal-600/30"
              title="Open Live Production App"
            >
              <span>Live</span>
              <FiArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Project Title */}
        <Link to={`/projects/${project.slug}`} className="block group/link">
          <h3 className="text-xl font-black text-slate-900 dark:text-white group-hover/link:text-teal-600 dark:group-hover/link:text-teal-400 transition-colors line-clamp-1 mb-2.5 tracking-tight">
            {project.title}
          </h3>
        </Link>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mb-6 font-normal">
          {project.description}
        </p>

        {/* Tech Stack Pills */}
        {Array.isArray(project.techStack) && project.techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.slice(0, 4).map((tech, i) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
              >
                {tech}
              </span>
            ))}
            {project.techStack.length > 4 && (
              <span className="px-2 py-1 rounded-lg text-[10px] font-mono text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                +{project.techStack.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card Action Footer */}
      <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
        <Link
          to={`/projects/${project.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-teal-600 dark:text-teal-400 group-hover:text-teal-500 transition-colors"
        >
          <span>View Case Study</span>
          <FiArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </Link>

        <div className="flex items-center gap-1">
          {project.githubClientUrl && (
            <a
              href={project.githubClientUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              title="Frontend Client Code"
            >
              <FiCode className="w-4 h-4 text-teal-500" />
            </a>
          )}
          {project.githubServerUrl && (
            <a
              href={project.githubServerUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              title="Backend Server Code"
            >
              <FiDatabase className="w-4 h-4 text-emerald-500" />
            </a>
          )}
          {project.githubUrl && !project.githubClientUrl && !project.githubServerUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              title="GitHub Repo"
            >
              <FiGithub className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export default ProjectCard;
