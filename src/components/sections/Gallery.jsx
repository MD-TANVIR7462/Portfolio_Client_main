import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiCamera,
  FiMaximize2,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiExternalLink,
  FiAward,
  FiMapPin,
  FiCalendar,
  FiGrid,
} from 'react-icons/fi';
import { useGetGalleryItemsQuery, useGetSettingsQuery } from '@/redux/api/apiSlice';
import { GalleryCardSkeleton } from '../common/Skeleton';
import { ErrorState, EmptyState } from '../common/FeedbackStates';
import { handleImageError } from '../../utils/imageFallback';

const INITIAL_WALL_LIMIT = 12;

export const Gallery = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const { data: settingsData } = useGetSettingsQuery();
  const {
    data: galleryData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetGalleryItemsQuery({ limit: 100, sortBy: 'order', sortOrder: 'asc' });

  const items = galleryData?.data?.items || [];

  const categories = useMemo(() => {
    const discovered = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    return ['All', ...discovered];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter(
      (item) => item.category?.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [items, selectedCategory]);

  const visibleItems = useMemo(() => {
    if (showAllPhotos || filteredItems.length <= INITIAL_WALL_LIMIT) {
      return filteredItems;
    }
    return filteredItems.slice(0, INITIAL_WALL_LIMIT);
  }, [filteredItems, showAllPhotos]);

  const activeItem =
    lightboxIndex !== null && filteredItems[lightboxIndex]
      ? filteredItems[lightboxIndex]
      : null;

  const handleNext = useCallback(() => {
    if (filteredItems.length <= 1) return;
    setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % filteredItems.length));
  }, [filteredItems.length]);

  const handlePrev = useCallback(() => {
    if (filteredItems.length <= 1) return;
    setLightboxIndex((prev) =>
      prev === null ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length
    );
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, handleNext, handlePrev]);

  return (
    <section
      id="gallery"
      className="py-28 relative overflow-hidden bg-slate-50/60 dark:bg-slate-900/25"
    >
      {/* Background Ambient Glow */}
      <div className="absolute top-1/3 left-1/4 w-[620px] h-[340px] bg-gradient-to-r from-teal-500/10 via-emerald-500/5 to-cyan-500/10 blur-[140px] pointer-events-none rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-800/80 text-teal-700 dark:text-teal-300 text-[11px] font-mono font-bold mb-3 uppercase tracking-wider shadow-xs">
            <FiCamera className="w-3.5 h-3.5" />
            {settingsData?.data?.sectionHeaders?.gallery?.badge ||
              'Moments, Milestones & Office Life'}
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
            {settingsData?.data?.sectionHeaders?.gallery?.title ||
              'Awards, Hackathons & Photo Wall'}
          </h2>
          <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {settingsData?.data?.sectionHeaders?.gallery?.subtitle ||
              'Snapshots from awards & prize ceremonies, Employee of the Year honors, hackathons, office life, company visits, and tours.'}
          </p>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 2 && (
          <div className="flex flex-wrap items-center justify-center p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-inner max-w-fit mx-auto mb-12 gap-1">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              const catCount =
                cat === 'All'
                  ? items.length
                  : items.filter((i) => i.category?.toLowerCase() === cat.toLowerCase()).length;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setShowAllPhotos(false);
                    setLightboxIndex(null);
                  }}
                  className={`relative px-3.5 sm:px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all duration-200 cursor-pointer select-none ${
                    isActive
                      ? 'text-white shadow-md shadow-teal-500/20'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeGalleryTab"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span>{cat === 'All' ? 'All Photos' : cat}</span>
                    <span className="text-[10px] opacity-75">({catCount})</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Masonry Photo Wall */}
        {isLoading || isFetching ? (
          <GalleryCardSkeleton count={6} />
        ) : isError ? (
          <ErrorState onRetry={refetch} message="Failed to load photo wall." />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title="Photo wall is waiting for moments"
            description="Add award pictures, Employee of the Year highlights, hackathon snapshots, office life, and tour photos from the dashboard."
          />
        ) : (
          <>
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
              {visibleItems.map((item, idx) => (
                <motion.figure
                  key={item._id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25), duration: 0.4 }}
                  onClick={() => setLightboxIndex(idx)}
                  className="break-inside-avoid group relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 dark:border-slate-800/90 hover:border-teal-500/60 shadow-sm hover:shadow-2xl hover:shadow-teal-500/15 transition-all duration-300 cursor-pointer"
                >
                  {/* Edge-to-Edge Natural Aspect Photo */}
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    onError={handleImageError}
                    className="w-full h-auto block object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                  />

                  {/* Subtle Gradient Scrim Over Bottom Edge */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/30 opacity-75 group-hover:opacity-95 transition-opacity duration-300 pointer-events-none" />

                  {/* Top Minimal Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-950/75 text-teal-300 backdrop-blur-md border border-white/10 shadow-xs">
                      {item.category || 'Moment'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {item.featured && (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/95 text-slate-950 shadow-xs"
                          title="Highlighted Achievement"
                        >
                          <FiAward className="w-3 h-3" />
                          Highlight
                        </span>
                      )}
                      <span className="w-7 h-7 rounded-full bg-slate-950/70 text-white backdrop-blur-md border border-white/15 flex items-center justify-center opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200">
                        <FiMaximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>

                  {/* Bottom Wall Caption Overlay */}
                  <figcaption className="absolute inset-x-0 bottom-0 p-4 flex flex-col justify-end">
                    <h3 className="text-sm sm:text-base font-bold text-white leading-snug tracking-tight drop-shadow-xs line-clamp-2">
                      {item.title}
                    </h3>

                    {(item.location || item.eventDate || item.clientName) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-200/90">
                        {(item.location || item.clientName) && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                            <FiMapPin className="w-3 h-3 text-teal-400 shrink-0" />
                            {item.location || item.clientName}
                          </span>
                        )}
                        {item.eventDate && (
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <FiCalendar className="w-3 h-3 text-teal-400 shrink-0" />
                            {item.eventDate}
                          </span>
                        )}
                      </div>
                    )}

                    {item.description && (
                      <p className="mt-1.5 text-xs text-slate-200/90 line-clamp-2 leading-relaxed max-h-0 opacity-0 group-hover:max-h-16 group-hover:opacity-100 transition-all duration-300 overflow-hidden">
                        {item.description}
                      </p>
                    )}
                  </figcaption>
                </motion.figure>
              ))}
            </div>

            {/* Expand Wall Button if more photos exist */}
            {filteredItems.length > INITIAL_WALL_LIMIT && (
              <div className="mt-12 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllPhotos((prev) => !prev)}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-teal-500/50 text-slate-900 dark:text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                >
                  <FiGrid className="w-4 h-4 text-teal-500" />
                  <span>
                    {showAllPhotos
                      ? 'Show Fewer Photos'
                      : `View All Photos on Wall (${filteredItems.length})`}
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Fullscreen Photo Wall Lightbox */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 bg-slate-950/94 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
            >
              {/* Lightbox Header */}
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30 shrink-0">
                    {activeItem.category || 'Moment'}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">
                    {activeItem.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-slate-400 px-2">
                    {lightboxIndex + 1} / {filteredItems.length}
                  </span>
                  {activeItem.projectUrl && (
                    <a
                      href={activeItem.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-mono font-bold transition-colors"
                    >
                      <span>Link</span>
                      <FiExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(null)}
                    aria-label="Close photo"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Full Resolution Image Stage */}
              <div className="relative flex-1 bg-black flex items-center justify-center min-h-[280px] max-h-[70vh] overflow-hidden">
                <img
                  src={activeItem.image}
                  alt={activeItem.title}
                  onError={handleImageError}
                  className="max-w-full max-h-[70vh] object-contain"
                />

                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous photo"
                      className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 p-2.5 sm:p-3 rounded-full bg-slate-900/80 hover:bg-teal-600 text-white border border-slate-700/80 backdrop-blur-md transition-all cursor-pointer shadow-lg"
                    >
                      <FiChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next photo"
                      className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 p-2.5 sm:p-3 rounded-full bg-slate-900/80 hover:bg-teal-600 text-white border border-slate-700/80 backdrop-blur-md transition-all cursor-pointer shadow-lg"
                    >
                      <FiChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Photo Details & Story Bar */}
              <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/95 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-400">
                  {(activeItem.location || activeItem.clientName) && (
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <FiMapPin className="w-3.5 h-3.5 text-teal-400" />
                      {activeItem.location || activeItem.clientName}
                    </span>
                  )}
                  {activeItem.eventDate && (
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <FiCalendar className="w-3.5 h-3.5 text-teal-400" />
                      {activeItem.eventDate}
                    </span>
                  )}
                </div>

                {activeItem.description && (
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {activeItem.description}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Gallery;
