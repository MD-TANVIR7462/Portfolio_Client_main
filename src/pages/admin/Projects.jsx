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
  FiStar,
} from 'react-icons/fi';
import {
  useGetProjectsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useQuickUpdateProjectMutation,
  useDeleteProjectMutation,
  useReorderProjectsMutation,
} from '@/redux/api/apiSlice';
import DataTable from '@/components/Shared/DataTable/DataTable';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { ImageUpload, GalleryUpload } from '@/components/common/ImageUpload';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { OrderArrangementModal } from '@/components/common/OrderArrangementModal';
import { ErrorState } from '@/components/common/FeedbackStates';
import { Switch } from '@/components/common/Switch';

const projectFormSchema = z.object({
  title: z.string().min(2, 'Title is required'),
  slug: z.string().optional(),
  category: z.string().min(2, 'Category is required'),
  description: z.string().min(10, 'Short description is required'),
  content: z.string().optional(),
  thumbnail: z.string().url('Must be a valid image URL'),
  liveUrl: z.string().url('Must be a valid URL').or(z.literal('')),
  githubUrl: z.string().url('Must be a valid URL').or(z.literal('')),
  githubClientUrl: z.string().url('Must be a valid URL').or(z.literal('')),
  githubServerUrl: z.string().url('Must be a valid URL').or(z.literal('')),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  galleryImagesString: z.string().optional(),
  techStackString: z.string().min(2, 'Comma separated tech stack (e.g. React, Node.js)'),
  keyFeaturesString: z.string().optional(),
  challenges: z.string().optional(),
  order: z.coerce.number().int().min(0, 'Order must be 0 or higher').default(1),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  status: z.enum(['ongoing', 'completed']).default('completed'),
});

const FILTER_TABS = [
  { id: 'all', label: 'All Projects' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Inactive' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'featured', label: 'Featured' },
];

export const AdminProjects = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('order');
  const [sortOrder, setSortOrder] = useState('asc');
  const [activeFilter, setActiveFilter] = useState('all');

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
    status: activeFilter === 'ongoing' ? 'ongoing' : undefined,
    featured: activeFilter === 'featured' ? 'true' : undefined,
  };

  const {
    data: projectsData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetProjectsQuery(queryParams);

  // Full list sorted by curated order for seamless arrangement modal
  const [isArrangeOpen, setIsArrangeOpen] = useState(false);
  const { data: arrangeListData } = useGetProjectsQuery(
    { all: 'true', limit: 200, sortBy: 'order', sortOrder: 'asc' },
    { skip: !isArrangeOpen }
  );

  const [createProject, { isLoading: isCreating }] = useCreateProjectMutation();
  const [updateProject, { isLoading: isUpdating }] = useUpdateProjectMutation();
  const [quickUpdateProject] = useQuickUpdateProjectMutation();
  const [deleteProject, { isLoading: isDeleting }] = useDeleteProjectMutation();
  const [reorderProjects, { isLoading: isReordering }] = useReorderProjectsMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      status: 'completed',
      featured: false,
      isActive: true,
      order: 1,
    },
  });

  const thumbnailValue = watch('thumbnail');
  const galleryImagesValue = watch('galleryImagesString');

  const projects = projectsData?.data?.projects || [];
  const total = projectsData?.data?.pagination?.total || projects.length;

  const openCreateModal = () => {
    setEditingProject(null);
    const maxOrder = projects.reduce((max, p) => Math.max(max, Number(p.order) || 0), 0);
    reset({
      title: '',
      slug: '',
      category: 'Full Stack',
      description: '',
      content: '',
      thumbnail: '',
      galleryImagesString: '',
      liveUrl: '',
      githubUrl: '',
      githubClientUrl: '',
      githubServerUrl: '',
      startDate: '',
      endDate: '',
      techStackString: '',
      keyFeaturesString: '',
      challenges: '',
      order: maxOrder + 1,
      featured: false,
      isActive: true,
      status: 'completed',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (proj) => {
    setEditingProject(proj);
    reset({
      title: proj.title,
      slug: proj.slug,
      category: proj.category,
      description: proj.description,
      content: proj.content || '',
      thumbnail: proj.thumbnail,
      galleryImagesString: Array.isArray(proj.images) ? proj.images.join('\n') : '',
      liveUrl: proj.liveUrl || '',
      githubUrl: proj.githubUrl || '',
      githubClientUrl: proj.githubClientUrl || '',
      githubServerUrl: proj.githubServerUrl || '',
      startDate: proj.startDate || '',
      endDate: proj.endDate || '',
      techStackString: proj.techStack ? proj.techStack.join(', ') : '',
      keyFeaturesString: Array.isArray(proj.keyFeatures) ? proj.keyFeatures.join('\n') : '',
      challenges: proj.challenges || '',
      order: proj.order ?? 0,
      featured: proj.featured || false,
      isActive: proj.isActive !== false,
      status: proj.status || 'completed',
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (values) => {
    const techStack = values.techStackString
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const keyFeatures = values.keyFeaturesString
      ? values.keyFeaturesString.split('\n').map((f) => f.trim()).filter(Boolean)
      : [];

    const extraImages = values.galleryImagesString
      ? values.galleryImagesString.split('\n').map((img) => img.trim()).filter(Boolean)
      : [];

    const allImages = [values.thumbnail, ...extraImages.filter((img) => img !== values.thumbnail)];

    const payload = {
      ...values,
      order: Number(values.order) || 0,
      techStack,
      keyFeatures,
      images: allImages,
    };

    try {
      if (editingProject) {
        await updateProject({ id: editingProject._id, ...payload }).unwrap();
        toast.success('Project updated successfully');
      } else {
        await createProject(payload).unwrap();
        toast.success('Project created successfully');
      }
      setIsModalOpen(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Operation failed');
    }
  };

  const handleQuickToggle = async (row, patch, successMsg) => {
    try {
      await quickUpdateProject({ id: row._id, ...patch }).unwrap();
      toast.success(successMsg);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Quick update failed');
    }
  };

  const handleInlineMove = async (rowIndex, direction) => {
    const targetIndex = rowIndex + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;

    const current = projects[rowIndex];
    const neighbor = projects[targetIndex];
    const currentOrder = Number(current.order) || rowIndex + 1;
    const neighborOrder = Number(neighbor.order) || targetIndex + 1;

    // Ensure distinct order numbers when two adjacent projects previously shared the same order
    const nextCurrentOrder = currentOrder === neighborOrder ? targetIndex + 1 : neighborOrder;
    const nextNeighborOrder = currentOrder === neighborOrder ? rowIndex + 1 : currentOrder;

    try {
      await reorderProjects([
        { _id: current._id, order: nextCurrentOrder },
        { _id: neighbor._id, order: nextNeighborOrder },
      ]).unwrap();
      toast.success('Project order updated');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Reorder failed');
    }
  };

  const handleSaveArrangement = async (orderedPayload) => {
    try {
      await reorderProjects(orderedPayload).unwrap();
      toast.success('Projects display order saved');
      setIsArrangeOpen(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save order');
    }
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteProject(deleteTargetId).unwrap();
      toast.success('Project deleted');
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
      flex: 0.7,
      minWidth: 105,
      cellRenderer: (params) => {
        const row = params?.data;
        const rowIndex = projects.findIndex((p) => p._id === row?._id);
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
                disabled={rowIndex === -1 || rowIndex >= projects.length - 1}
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
      headerName: 'PROJECT TITLE',
      flex: 1.5,
      minWidth: 200,
      cellRenderer: (params) => {
        const row = params?.data;
        if (!row) return '-';
        return (
          <div className="flex items-center gap-2.5">
            <img
              src={row.thumbnail}
              alt=""
              className={`w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 ${
                row.isActive === false ? 'opacity-45 grayscale' : ''
              }`}
            />
            <div className="truncate">
              <span className="font-semibold text-slate-900 dark:text-white truncate block">
                {row.title}
              </span>
              <span className="text-[10px] text-slate-400 block truncate">{row.slug}</span>
            </div>
          </div>
        );
      },
    },
    {
      field: 'category',
      headerName: 'CATEGORY',
      flex: 0.9,
      minWidth: 110,
      cellRenderer: (params) => (
        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          {params?.value || '-'}
        </span>
      ),
    },
    {
      field: 'techStack',
      headerName: 'TECH STACK',
      flex: 1.3,
      minWidth: 160,
      cellRenderer: (params) => {
        const stack = params?.value;
        if (!Array.isArray(stack)) return '-';
        return (
          <div className="flex items-center gap-1 overflow-hidden">
            {stack.slice(0, 3).map((t, i) => (
              <span
                key={i}
                className="px-1.5 py-0.5 rounded text-[10px] bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-medium"
              >
                {t}
              </span>
            ))}
            {stack.length > 3 && (
              <span className="text-[10px] text-slate-400">+{stack.length - 3}</span>
            )}
          </div>
        );
      },
    },
    {
      field: 'featured',
      headerName: 'FEATURED',
      flex: 0.8,
      minWidth: 105,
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
                !isFeatured ? 'Marked as Featured' : 'Removed from Featured'
              );
            }}
            title="Click to toggle Featured"
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
              isFeatured
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300/60 dark:border-amber-700/60'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <FiStar className={`w-3 h-3 ${isFeatured ? 'fill-amber-500' : ''}`} />
            {isFeatured ? 'Featured' : 'Standard'}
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
                !active ? 'Project is now Active on portfolio' : 'Project hidden (Inactive)'
              );
            }}
            title="Click to toggle Active / Inactive"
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
    {
      field: 'status',
      headerName: 'STATUS',
      flex: 0.85,
      minWidth: 115,
      cellRenderer: (params) => {
        const row = params?.data;
        if (!row) return '-';
        const isOngoing = row.status === 'ongoing';
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const nextStatus = isOngoing ? 'completed' : 'ongoing';
              handleQuickToggle(row, { status: nextStatus }, `Status changed to ${nextStatus}`);
            }}
            title="Click to toggle Completed / Ongoing"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize cursor-pointer transition-colors ${
              isOngoing
                ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-300/60 dark:border-teal-700/60'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isOngoing && <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />}
            {row.status || 'completed'}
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
            Project Showcase
          </h2>
          <p className="text-xs text-slate-500">
            Arrange display order (#1 shows first), toggle Active/Inactive visibility, and manage ongoing builds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" icon={FiMove} onClick={() => setIsArrangeOpen(true)}>
            Arrange Order
          </Button>
          <Button onClick={openCreateModal} icon={FiPlus}>
            Add Project
          </Button>
        </div>
      </div>

      {/* Quick Filter Pills */}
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
        <ErrorState onRetry={refetch} message="Failed to load projects." />
      ) : (
        <DataTable
          title="All Portfolio Projects"
          data={projects}
          columns={columns}
          sl={true}
          loading={isLoading}
          navigating={isFetching}
          searchPlaceholder="Search projects by title, category, tech..."
          searchKeys={['title', 'category', 'techStack', 'description']}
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
      )}

      {/* Arrange Order Modal */}
      <OrderArrangementModal
        isOpen={isArrangeOpen}
        onClose={() => setIsArrangeOpen(false)}
        title="Arrange Projects Display Order"
        subtitle="Drag projects or use arrows to decide which project shows first (#1) and which shows last across Home Featured, Ongoing Builds, and All Projects."
        items={arrangeListData?.data?.projects || projects}
        onSave={handleSaveArrangement}
        isSaving={isReordering}
        getTitle={(p) => p.title}
        getMeta={(p) => p.category}
        getImage={(p) => p.thumbnail}
        renderBadges={(p) => (
          <>
            {p.isActive === false && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                Inactive
              </span>
            )}
            {p.featured && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
                Featured
              </span>
            )}
            {p.status === 'ongoing' && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                Ongoing
              </span>
            )}
          </>
        )}
      />

      {/* Project Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProject ? 'Edit Project' : 'Create New Project'}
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
                label="Project Title"
                placeholder="e.g. CloudOps Dashboard"
                error={errors.title?.message}
                {...register('title')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Category"
              placeholder="Full Stack / Frontend / Backend"
              error={errors.category?.message}
              {...register('category')}
            />
            <Input
              label="Technologies (comma separated)"
              placeholder="React, RTK Query, Node.js"
              error={errors.techStackString?.message}
              {...register('techStackString')}
            />
          </div>

          <ImageUpload
            label="Project Thumbnail"
            folder="portfolio/projects"
            value={thumbnailValue}
            onChange={(url) => setValue('thumbnail', url, { shouldValidate: true, shouldDirty: true })}
            previewClassName="w-28 h-20 rounded-xl"
            helperText="Upload thumbnail directly to Cloudinary or paste a direct URL."
            error={errors.thumbnail?.message}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Live Demo URL (optional)"
              placeholder="https://example.com"
              error={errors.liveUrl?.message}
              {...register('liveUrl')}
            />
            <Input
              label="Main GitHub Repository (optional)"
              placeholder="https://github.com/..."
              error={errors.githubUrl?.message}
              {...register('githubUrl')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Project Start Date (e.g. Jan 2024)"
              placeholder="e.g. Jan 2024"
              error={errors.startDate?.message}
              {...register('startDate')}
            />
            <Input
              label="Project End Date (e.g. Present / Mar 2024)"
              placeholder="e.g. Completed or Present"
              error={errors.endDate?.message}
              {...register('endDate')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Frontend GitHub Repo URL"
              placeholder="https://github.com/user/project-client"
              error={errors.githubClientUrl?.message}
              {...register('githubClientUrl')}
            />
            <Input
              label="Backend GitHub Repo URL"
              placeholder="https://github.com/user/project-server"
              error={errors.githubServerUrl?.message}
              {...register('githubServerUrl')}
            />
          </div>

          <GalleryUpload
            label="Additional Screenshot Gallery (Upload or paste URLs one per line)"
            folder="portfolio/projects/gallery"
            value={galleryImagesValue}
            onChange={(val) => setValue('galleryImagesString', val, { shouldValidate: true, shouldDirty: true })}
            error={errors.galleryImagesString?.message}
          />

          <Textarea
            label="Key Architecture Features (one per line)"
            rows={3}
            placeholder="Role-based access control with refresh token rotation&#10;Server-side pagination and real-time WebSocket updates&#10;Modular micro-architecture pattern"
            error={errors.keyFeaturesString?.message}
            {...register('keyFeaturesString')}
          />

          <Textarea
            label="Challenges Faced & Solutions Engineered"
            rows={2}
            placeholder="Encountered high latency on complex aggregations; resolved with compound indexes..."
            error={errors.challenges?.message}
            {...register('challenges')}
          />

          <Textarea
            label="Short Description"
            rows={2}
            placeholder="Brief summary shown on portfolio cards..."
            error={errors.description?.message}
            {...register('description')}
          />

          <Textarea
            label="Detailed Content / Case Study"
            rows={4}
            placeholder="Comprehensive description for the detail modal..."
            error={errors.content?.message}
            {...register('content')}
          />

          <div className="flex flex-wrap items-center gap-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
            <Switch
              label="Active on Portfolio"
              description="Visible to public visitors"
              {...register('isActive')}
            />

            <Switch
              label="Featured Project"
              description="Highlighted badge in showcase"
              {...register('featured')}
            />

            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 ml-auto">
              <span>Status:</span>
              <select
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                {...register('status')}
              >
                <option value="completed">Completed</option>
                <option value="ongoing">Ongoing</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isCreating || isUpdating}
            >
              {editingProject ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        title="Delete Project?"
        message="This project will be permanently removed from your portfolio."
      />
    </div>
  );
};
export default AdminProjects;
