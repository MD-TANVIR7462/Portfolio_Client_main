import React, { useState, useEffect } from 'react';
import {
  FiArrowUp,
  FiArrowDown,
  FiChevronsUp,
  FiChevronsDown,
  FiMenu,
  FiRotateCcw,
  FiSave,
} from 'react-icons/fi';
import { Modal } from './Modal';
import { Button } from './Button';
import { handleImageError } from '@/utils/imageFallback';

/**
 * Reusable interactive order arrangement modal supporting drag-and-drop and arrow controls.
 */
export const OrderArrangementModal = ({
  isOpen,
  onClose,
  title = 'Arrange Display Order',
  subtitle = 'Drag rows or use the arrow controls to choose which item shows first (#1) and which shows last.',
  items = [],
  onSave,
  isSaving = false,
  getTitle = (item) => item?.title || 'Untitled',
  getMeta = (item) => item?.category || '',
  getImage = (item) => item?.thumbnail || item?.image || '',
  renderBadges,
}) => {
  const [orderedList, setOrderedList] = useState([]);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const sorted = [...items].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      setOrderedList(sorted);
      setDragIndex(null);
      setDragOverIndex(null);
    }
  }, [isOpen, items]);

  const moveItem = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= orderedList.length || fromIdx === toIdx) return;
    setOrderedList((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleDrop = (dropIdx) => {
    if (dragIndex !== null && dragIndex !== dropIdx) {
      moveItem(dragIndex, dropIdx);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleReset = () => {
    const sorted = [...items].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    setOrderedList(sorted);
  };

  const handleConfirmSave = async () => {
    const payload = orderedList.map((item, idx) => ({
      _id: item._id,
      order: idx + 1,
    }));
    await onSave(payload);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-3xl">
      <div className="space-y-4">
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{subtitle}</p>

        {orderedList.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No items available to arrange yet.
          </div>
        ) : (
          <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2">
            {orderedList.map((item, index) => {
              const imageUrl = getImage(item);
              const isDragging = dragIndex === index;
              const isDragTarget = dragOverIndex === index && dragIndex !== index;

              return (
                <div
                  key={item._id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverIndex !== index) setDragOverIndex(index);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === index) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(index);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`flex items-center justify-between gap-3 p-3 rounded-2xl border transition-all cursor-grab active:cursor-grabbing ${
                    isDragging
                      ? 'opacity-50 border-teal-500 bg-teal-50/40 dark:bg-teal-950/30'
                      : isDragTarget
                      ? 'border-teal-500 ring-2 ring-teal-500/30 bg-teal-50/60 dark:bg-teal-950/40'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 hover:border-teal-500/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <FiMenu className="w-4 h-4 text-slate-400 shrink-0" />

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-black text-teal-600 dark:text-teal-400 flex items-center justify-center shadow-xs">
                        {index + 1}
                      </span>
                      {index === 0 && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase bg-teal-500/15 text-teal-600 dark:text-teal-400">
                          First
                        </span>
                      )}
                      {index === orderedList.length - 1 && orderedList.length > 1 && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase bg-slate-200 dark:bg-slate-800 text-slate-500">
                          Last
                        </span>
                      )}
                    </div>

                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt=""
                        onError={handleImageError}
                        className="w-11 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {getTitle(item)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {getMeta(item) && (
                          <span className="text-[10px] font-mono text-slate-400 truncate">
                            {getMeta(item)}
                          </span>
                        )}
                        {renderBadges && renderBadges(item)}
                      </div>
                    </div>
                  </div>

                  {/* Quick Directional Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveItem(index, 0)}
                      title="Move to First (#1)"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <FiChevronsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveItem(index, index - 1)}
                      title="Move Up"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <FiArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === orderedList.length - 1}
                      onClick={() => moveItem(index, index + 1)}
                      title="Move Down"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <FiArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === orderedList.length - 1}
                      onClick={() => moveItem(index, orderedList.length - 1)}
                      title="Move to Last"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-teal-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <FiChevronsDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="secondary" icon={FiRotateCcw} onClick={handleReset}>
            Reset
          </Button>
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              icon={FiSave}
              isLoading={isSaving}
              disabled={orderedList.length === 0}
              onClick={handleConfirmSave}
            >
              Save Display Order
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
