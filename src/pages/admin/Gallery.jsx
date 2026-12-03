import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import {
  FiPlus,
  FiMove,
  FiArrowUp,
  FiArrowDown,
  FiEye,
  FiEyeOff,
  FiAward,
  FiGrid,
  FiList,
  FiEdit2,
  FiTrash2,
  FiMapPin,
  FiCalendar,
} from 'react-icons/fi';
import {
  useGetGalleryItemsQuery,
  useCreateGalleryItemMutation,
  useUpdateGalleryItemMutation,
  useQuickUpdateGalleryItemMutation,
  useDeleteGalleryItemMutation,
  useReorderGalleryItemsMutation,
} from '@/redux/api/apiSlice';
import DataTable from '@/components/Shared/DataTable/DataTable';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { ImageUpload } from '@/components/common/ImageUpload';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { OrderArrangementModal } from '@/components/common/OrderArrangementModal';
import { ErrorState, EmptyState } from '@/components/common/FeedbackStates';
import { Switch } from '@/components/common/Switch';
import { handleImageError } from '@/utils/imageFallback';

const gallerySchema = z.object({
  title: z.string().min(2, 'Title is required'),
  category: z.string().min(2, 'Category is required'),
  image: z.string().url('Must be a valid image URL'),
  location: z.string().optional(),
  eventDate: z.string().optional(),
  projectUrl: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
  description: z.string().optional(),
  order: z.coerce.number().int().min(0, 'Order must be 0 or higher').default(1),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const CATEGORY_PRESETS = [
  'Awards & Prizes',
  'Employee of the Year',
  'Hackathons',
  'Office & Work',
  'Tours & Visits',
  'Team & Events',
  'Designs & UI',
];

const FILTER_TABS = [
  { id: 'all', label: 'All Photos' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Inactive' },
  { id: 'featured', label: 'Highlights' },
];

export const AdminGallery = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('order');
  const [sortOrder, setSortOrder] = useState('asc');
  const [activeFilter, setActiveFilter] = useState('all');
  const [viewMode, setViewMode] = useState('wall');

  const queryParams = {
    all: 'true',
    page,
    limit: pageSize,
    search,
    sortBy,
    sortOrder,
    isActive:
      activeFilter === 'active'
        ? 'true'
        : activeFilter === 'inactive'
        ? 'false'
        : undefined,
    featured: activeFilter === 'featured' ? 'true' : undefined,
  };

  const {
    data: galleryData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetGalleryItemsQuery(queryParams);

  const [isArrangeOpen, setIsArrangeOpen] = useState(false);
  const { data: arrangeListData } = useGetGalleryItemsQuery(
    { all: 'true', limit: 200, sortBy: 'order', sortOrder: 'asc' },
    { skip: !isArrangeOpen }
  );

  const [createGalleryItem, { isLoading: isCreating }] = useCreateGalleryItemMutation();
  const [updateGalleryItem, { isLoading: isUpdating }] = useUpdateGalleryItemMutation();
  const [quickUpdateGalleryItem] = useQuickUpdateGalleryItemMutation();
  const [deleteGalleryItem, { isLoading: isDeleting }] = useDeleteGalleryItemMutation();
  const [reorderGalleryItems, { isLoading: isReordering }] = useReorderGalleryItemsMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(gallerySchema),
    defaultValues: {
      category: 'Awards & Prizes',
      order: 1,
      featured: false,
      isActive: true,
    },
  });

  const imageValue = watch('image');
  const categoryValue = watch('category');

  const items = galleryData?.data?.items || [];
  const total = galleryData?.data?.pagination?.total || items.length;

  const openCreateModal = () => {
    setEditingItem(null);
    const maxOrder = items.reduce((max, i) => Math.max(max, Number(i.order) || 0), 0);
    reset({
      title: '',
      category: 'Awards & Prizes',
      image: '',
      location: '',
      eventDate: '',
      projectUrl: '',
      description: '',
      order: maxOrder + 1,
      featured: false,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    reset({
      title: item.title,
      category: item.category || 'Awards & Prizes',
      image: item.image,
      location: item.location || item.clientName || '',
      eventDate: item.eventDate || '',
      projectUrl: item.projectUrl || '',
      description: item.description || '',
      order: item.order ?? 0,
      featured: item.featured || false,
      isActive: item.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (values) => {
    const payload = {
      title: values.title,
      category: values.category,
      image: values.image,
      location: values.location || '',
      eventDate: values.eventDate || '',
      projectUrl: values.projectUrl || '',
      description: values.description || '',
      order: Number(values.order) || 0,
      featured: values.featured,
      isActive: values.isActive,
    };

    try {
      if (editingItem) {
        await updateGalleryItem({ id: editingItem._id, ...payload }).unwrap();
        toast.success('Photo updated successfully');
      } else {
        await createGalleryItem(payload).unwrap();
        toast.success('Photo added to your wall');
      }
      setIsModalOpen(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Operation failed');
    }
  };

  const handleQuickToggle = async (row, patch, successMsg) => {
    try {
      await quickUpdateGalleryItem({ id: row._id, ...patch }).unwrap();
      toast.success(successMsg);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Update failed');
    }
  };

  const handleInlineMove = async (rowIndex, direction) => {
    const targetIndex = rowIndex + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const current = items[rowIndex];
    const neighbor = items[targetIndex];
    const currentOrder = Number(current.order) || rowIndex + 1;
    const neighborOrder = Number(neighbor.order) || targetIndex + 1;

    const nextCurrentOrder = currentOrder === neighborOrder ? targetIndex + 1 : neighborOrder;
    const nextNeighborOrder = currentOrder === neighborOrder ? rowIndex + 1 : currentOrder;

    try {
      await reorderGalleryItems([
        { _id: current._id, order: nextCurrentOrder },
        { _id: neighbor._id, order: nextNeighborOrder },
      ]).unwrap();
      toast.success('Photo order updated');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Reorder failed');
    }
  };

  const handleSaveArrangement = async (orderedPayload) => {
    try {
      await reorderGalleryItems(orderedPayload).unwrap();
      toast.success('Photo wall display order saved');
      setIsArrangeOpen(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save order');
    }
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteGalleryItem(deleteTargetId).unwrap();
      toast.success('Photo removed from wall');
      setDeleteTargetId(null);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Delete failed');
    }
  };

  const columns = [
    {
      field: 'order',
      headerName: 'ORDER',
      flex: 0.65,
      minWidth: 100,
      cellRenderer: (params) => {
        const row = params?.data;
        const rowIndex = items.findIndex((i) => i._id === row?._id);
        if (!row) return '-';
        return (
          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <span className="px-2 py-0.5 rounded-lg text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
              #{row.order ?? 0}
            </span>
            <div className="flex flex-col">
              <button
                type="button"
                disabled={rowIndex <= 0}
                onClick={() => handleInlineMove(rowIndex, -1)}
                title="Move Earlier"
                className="p-0.5 text-slate-400 hover:text-teal-600 disabled:opacity-25 cursor-pointer"
              >
                <FiArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={rowIndex === -1 || rowIndex >= items.length - 1}
                onClick={() => handleInlineMove(rowIndex, 1)}
                title="Move Later"
                className="p-0.5 text-slate-400 hover:text-teal-600 disabled:opacity-25 cursor-pointer"
              >
                <FiArrowDown className="w-3 h-3" />
              </button>
            </div>
          </div>
        );
      },
    },
    {
      field: 'title',
      headerName: 'MOMENT / PHOTO',
      flex: 1.6,
      minWidth: 220,
      cellRenderer: (params) => {
        const row = params?.data;
        if (!row) return '-';
        return (
          <div className="flex items-center gap-3">
            <img
              src={row.image}
              alt=""
              onError={handleImageError}
              className={`w-12 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 ${
                row.isActive === false ? 'opacity-45 grayscale' : ''
              }`}
            />
            <div className="truncate">
              <span className="font-semibold text-slate-900 dark:text-white truncate block">
                {row.title}
              </span>
              <span className="text-[10px] text-slate-400 block truncate">
                {[row.location || row.clientName, row.eventDate].filter(Boolean).join(' • ') ||
                  row.description ||
                  '—'}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      field: 'category',
      headerName: 'CATEGORY',
      flex: 1,
      minWidth: 140,
      cellRenderer: (params) => (
        <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          {params?.value || 'Moment'}
        </span>
      ),
    },
    {
      field: 'featured',
      headerName: 'HIGHLIGHT',
      flex: 0.8,
      minWidth: 110,
      cellRenderer: (params) => {
        const row = params?.data;
        if (!row) return '-';
        const isFeatured = Boolean(row.featured);
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleQuickToggle(
                row,
                { featured: !isFeatured },
                !isFeatured ? 'Marked as Highlight' : 'Removed from Highlights'
              );
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
              isFeatured
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300/60 dark:border-amber-700/60'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <FiAward className="w-3 h-3" />
            {isFeatured ? 'Highlight' : 'Standard'}
          </button>
        );
      },
    },
    {
      field: 'isActive',
      headerName: 'VISIBILITY',
      flex: 0.85,
      minWidth: 110,
      cellRenderer: (params) => {
        const row = params?.data;
        if (!row) return '-';
        const active = row.isActive !== false;
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleQuickToggle(
                row,
                { isActive: !active },
                !active ? 'Visible on Photo Wall' : 'Hidden from Photo Wall'
              );
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
              active
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-300/60 dark:border-emerald-700/60'
                : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-300/60 dark:border-rose-700/60'
            }`}
          >
            {active ? <FiEye className="w-3 h-3" /> : <FiEyeOff className="w-3 h-3" />}
            {active ? 'Active' : 'Inactive'}
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Moments & Photo Wall
          </h2>
          <p className="text-xs text-slate-500">
            Post photos of your awards, Employee of the Year honors, hackathons, office life, company visits, and tours.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Wall Preview vs Table Switch */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('wall')}
              title="Photo Wall Preview"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'wall'
                  ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FiGrid className="w-3.5 h-3.5" />
              Wall
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Table View"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FiList className="w-3.5 h-3.5" />
              Table
            </button>
          </div>

          <Button variant="secondary" icon={FiMove} onClick={() => setIsArrangeOpen(true)}>
            Arrange Order
          </Button>
          <Button onClick={openCreateModal} icon={FiPlus}>
            Add Photo
          </Button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTER_TABS.map((tab) => {
          const isSelected = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveFilter(tab.id);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-teal-500/40'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {isError ? (
        <ErrorState onRetry={refetch} message="Failed to load photo wall items." />
      ) : viewMode === 'table' ? (
        <DataTable
          title="Photo Wall Records"
          data={items}
          columns={columns}
          sl={true}
          loading={isLoading}
          navigating={isFetching}
          searchPlaceholder="Search photos by title, category, location, date..."
          searchKeys={['title', 'category', 'location', 'eventDate', 'description']}
          serverPagination={true}
          maxHeight="540px"
          onEdit={openEditModal}
          onDelete={(id) => setDeleteTargetId(id)}
          total={total}
          currentPage={page}
          pageSize={pageSize}
          quickFilterText={search}
          setQuickFilterText={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(1);
          }}
          onSort={(field, dir) => {
            setSortBy(field);
            setSortOrder(dir);
            setPage(1);
          }}
        />
      ) : isLoading ? (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="break-inside-avoid h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No photos added yet"
          description="Click Add Photo to upload your award ceremonies, Employee of the Year moments, hackathons, office life, and tour pictures."
        />
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
          {items.map((item) => {
            const active = item.isActive !== false;
            return (
              <div
                key={item._id}
                className={`break-inside-avoid group relative rounded-2xl overflow-hidden bg-slate-900 border shadow-sm transition-all ${
                  active
                    ? 'border-slate-200/90 dark:border-slate-800'
                    : 'border-rose-400/50 opacity-70 grayscale-[40%]'
                }`}
              >
                <img
                  src={item.image}
                  alt={item.title}
                  onError={handleImageError}
                  className="w-full h-auto block object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/35 pointer-events-none" />

                {/* Top Controls */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-950/80 text-white border border-white/10">
                      #{item.order ?? 0}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-950/80 text-teal-300 border border-white/10">
                      {item.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickToggle(
                          item,
                          { isActive: !active },
                          !active ? 'Visible on Photo Wall' : 'Hidden from Photo Wall'
                        )
                      }
                      title={active ? 'Set Inactive' : 'Set Active'}
                      className={`p-1.5 rounded-lg backdrop-blur-md border border-white/15 cursor-pointer transition-colors ${
                        active
                          ? 'bg-emerald-600/85 text-white hover:bg-emerald-500'
                          : 'bg-rose-600/85 text-white hover:bg-rose-500'
                      }`}
                    >
                      {active ? <FiEye className="w-3.5 h-3.5" /> : <FiEyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit Photo"
                      className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-teal-600 text-white backdrop-blur-md border border-white/15 cursor-pointer transition-colors"
                    >
                      <FiEdit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(item._id)}
                      title="Delete Photo"
                      className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-rose-600 text-white backdrop-blur-md border border-white/15 cursor-pointer transition-colors"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Bottom Caption */}
                <div className="absolute inset-x-0 bottom-0 p-3.5">
                  <p className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">
                    {item.title}
                  </p>
                  {(item.location || item.eventDate || item.clientName) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono text-slate-300">
                      {(item.location || item.clientName) && (
                        <span className="inline-flex items-center gap-1">
                          <FiMapPin className="w-3 h-3 text-teal-400" />
                          {item.location || item.clientName}
                        </span>
                      )}
                      {item.eventDate && (
                        <span className="inline-flex items-center gap-1">
                          <FiCalendar className="w-3 h-3 text-teal-400" />
                          {item.eventDate}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Arrange Order Modal */}
      <OrderArrangementModal
        isOpen={isArrangeOpen}
        onClose={() => setIsArrangeOpen(false)}
        title="Arrange Photo Wall Order"
        subtitle="Drag photos or use arrows to choose which photo shows first (#1) and which shows last on your wall."
        items={arrangeListData?.data?.items || items}
        onSave={handleSaveArrangement}
        isSaving={isReordering}
        getTitle={(i) => i.title}
        getMeta={(i) => [i.category, i.location || i.clientName, i.eventDate].filter(Boolean).join(' • ')}
        getImage={(i) => i.image}
        renderBadges={(i) => (
          <>
            {i.isActive === false && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                Inactive
              </span>
            )}
            {i.featured && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
                Highlight
              </span>
            )}
          </>
        )}
      />

      {/* Create / Edit Photo Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Photo Wall Moment' : 'Add Photo to Wall'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <Input
                label="Display Order (#1 First)"
                type="number"
                min="0"
                placeholder="1"
                error={errors.order?.message}
                {...register('order')}
              />
            </div>
            <div className="sm:col-span-2">
              <Input
                label="Moment / Photo Title"
                placeholder="e.g. Employee of the Year 2025 or Hackathon Winner"
                error={errors.title?.message}
                {...register('title')}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Input
              label="Category"
              placeholder="e.g. Awards & Prizes"
              error={errors.category?.message}
              {...register('category')}
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-slate-400 mr-1">Moments:</span>
              {CATEGORY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setValue('category', preset, { shouldValidate: true, shouldDirty: true })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                    categoryValue === preset
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-500/40'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <ImageUpload
            label="Photo Upload"
            folder="portfolio/gallery"
            value={imageValue}
            onChange={(url) => setValue('image', url, { shouldValidate: true, shouldDirty: true })}
            previewClassName="w-32 h-24 rounded-xl"
            helperText="Upload your picture directly to Cloudinary or paste a direct image URL."
            error={errors.image?.message}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location / Place (optional)"
              placeholder="e.g. SaibonSoft Office, Dhaka"
              error={errors.location?.message}
              {...register('location')}
            />
            <Input
              label="Date / Event (optional)"
              placeholder="e.g. Dec 2025 or Annual Tour"
              error={errors.eventDate?.message}
              {...register('eventDate')}
            />
          </div>

          <Textarea
            label="Caption / Story Behind This Photo (optional)"
            rows={3}
            placeholder="Receiving the Employee of the Year prize on stage, winning the 24-hour hackathon, or working with the engineering team..."
            error={errors.description?.message}
            {...register('description')}
          />

          <Input
            label="Related Link / News Post (optional)"
            placeholder="https://..."
            error={errors.projectUrl?.message}
            {...register('projectUrl')}
          />

          <div className="flex flex-wrap items-center gap-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
            <Switch
              label="Active on Wall"
              description="Visible to portfolio visitors"
              {...register('isActive')}
            />

            <Switch
              label="Highlight Badge"
              description="Show golden award badge"
              {...register('featured')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating || isUpdating}>
              {editingItem ? 'Save Changes' : 'Add to Photo Wall'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        title="Delete Photo?"
        message="This photo will be permanently removed from your wall."
      />
    </div>
  );
};

export default AdminGallery;
