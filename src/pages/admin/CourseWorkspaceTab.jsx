import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronsDownUp,
  FilePlus2,
  FolderPlus,
  Layers3,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { SimpleEditor } from "../../components/tiptap-templates/simple/simple-editor";
import TablePagination from "./TablePagination";
import { supabase } from "../../supabase-client";
import { courseStorageBucket } from "./catalogAdminHelpers";

const contentTypes = [
  { value: "text", label: "Text" },
  { value: "youtube", label: "YouTube video" },
  { value: "video", label: "Video file" },
  { value: "audio", label: "Audio file" },
  { value: "document", label: "Document" },
  { value: "link", label: "External link" },
];

const getModulePath = (module, modules) => {
  const path = [];
  const visited = new Set();
  let current = module;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current.title || "Untitled module");
    current = modules.find((candidate) => candidate.id === current.parent_module_id);
  }
  return path.join(" / ");
};

const getDescendantModuleIds = (moduleId, modules) => {
  const descendants = new Set();
  let hasNewDescendant = true;
  while (hasNewDescendant) {
    hasNewDescendant = false;
    for (const module of modules) {
      if (module.parent_module_id === moduleId || descendants.has(module.parent_module_id)) {
        if (module.id !== moduleId && !descendants.has(module.id)) {
          descendants.add(module.id);
          hasNewDescendant = true;
        }
      }
    }
  }
  return descendants;
};

const getCourseSnapshot = (course, items, modules) => ({
  course: { ...course },
  items: items.map((item) => ({ ...item })),
  modules: modules.map((module) => ({ ...module })),
});

const CourseLessonRow = ({
  item,
  index,
  isExpanded,
  modules,
  items,
  uploadingTarget,
  onDelete,
  onMove,
  onToggle,
  onUpdate,
  onUpload,
}) => {
  const typeLabel = contentTypes.find((type) => type.value === item.content_type)?.label || "Text";

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.025]">
      <div className="flex items-center gap-2 px-3">
        <button type="button" aria-expanded={isExpanded} onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left">
          <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--site-text-muted)] transition-transform ${isExpanded ? "rotate-180" : ""}`} />
          <span className="truncate text-sm font-medium text-[var(--site-text-muted)]">{item.title || `Lesson ${index + 1}`}</span>
          <span className="shrink-0 rounded-md border border-[var(--site-border)] px-2 py-0.5 text-[11px] text-[var(--site-text-muted)]">{typeLabel}</span>
          <span className={`hidden shrink-0 text-xs sm:inline ${item.is_active ? "text-[var(--site-brand-primary-text)]" : "text-[var(--site-text-muted)]"}`}>
            {item.is_active ? "Visible" : "Hidden"}
          </span>
        </button>
        <button type="button" onClick={onDelete} aria-label={`Delete ${item.title || `lesson ${index + 1}`}`} title="Delete lesson" className="rounded-md p-2 text-[var(--site-text-muted)] transition hover:bg-[var(--site-brand-accent)]/10 hover:text-[var(--site-brand-accent-text)]">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      {isExpanded ? (
        <div className="grid gap-3 border-t border-[var(--site-border)] p-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]">
            <span>Lesson title</span>
            <input value={item.title || ""} onChange={(event) => onUpdate("title", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" />
          </label>
          <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]">
            <span>Module</span>
            <select value={item.module_id || ""} onChange={(event) => onMove(event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none">
              <option value="" className="bg-[var(--site-background)]">Unassigned</option>
              {modules.map((module) => <option key={module.id} value={module.id} className="bg-[var(--site-background)]">{getModulePath(module, modules)}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]">
            <span>Content type</span>
            <select value={item.content_type || "text"} onChange={(event) => onUpdate("content_type", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none">
              {contentTypes.map((type) => <option key={type.value} value={type.value} className="bg-[var(--site-background)]">{type.label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]">
            <span>Unlock delay (days after purchase)</span>
            <input type="number" min="0" value={item.unlock_after_days || 0} onChange={(event) => onUpdate("unlock_after_days", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" />
          </label>
          <label className="space-y-1.5 text-sm text-[var(--site-text-muted)] sm:col-span-2">
            <span>Prerequisite lesson</span>
            <select value={item.unlock_on_completion_id || ""} onChange={(event) => onUpdate("unlock_on_completion_id", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none">
              <option value="" className="bg-[var(--site-background)]">None</option>
              {items.filter((candidate) => candidate.id !== item.id).map((candidate) => <option key={candidate.id} value={candidate.id} className="bg-[var(--site-background)]">{candidate.title || "Untitled lesson"}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm text-[var(--site-text-muted)] sm:col-span-2">
            <span>Description</span>
            <input value={item.description || ""} onChange={(event) => onUpdate("description", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" />
          </label>
          {item.content_type === "youtube" ? (
            <label className="space-y-1.5 text-sm text-[var(--site-text-muted)] sm:col-span-2">
              <span>YouTube URL</span>
              <input value={item.youtube_url || ""} onChange={(event) => onUpdate("youtube_url", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" placeholder="https://youtube.com/watch?v=..." />
            </label>
          ) : null}
          {["video", "audio", "document"].includes(item.content_type) ? (
            <div className="space-y-3 rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/30 p-4 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[var(--site-text-muted)]">Lesson file</p>
                  <p className="mt-1 text-xs text-[var(--site-text-muted)]">Upload to private course storage or use an external URL.</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--site-brand-primary)]/25 bg-[var(--site-brand-primary)]/10 px-3 py-2 text-sm font-medium text-[var(--site-brand-primary-text)] transition hover:bg-[var(--site-brand-primary)]/15">
                  <FilePlus2 className="h-4 w-4" />
                  {uploadingTarget === `course-media-${item.id}` ? "Uploading..." : "Upload file"}
                  <input type="file" accept={item.content_type === "video" ? "video/*" : item.content_type === "audio" ? "audio/*" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"} className="sr-only" onChange={onUpload} disabled={uploadingTarget === `course-media-${item.id}`} />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm text-[var(--site-text-muted)]">
                <span>Private storage path</span>
                <input value={item.storage_path || ""} onChange={(event) => onUpdate("storage_path", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" placeholder="courses/file.mp4" />
              </label>
              <label className="block space-y-1.5 text-sm text-[var(--site-text-muted)]">
                <span>External file URL (optional)</span>
                <input value={item.file_url || ""} onChange={(event) => onUpdate("file_url", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" placeholder="https://..." />
              </label>
            </div>
          ) : null}
          {item.content_type === "link" ? (
            <label className="space-y-1.5 text-sm text-[var(--site-text-muted)] sm:col-span-2">
              <span>External URL</span>
              <input value={item.external_url || ""} onChange={(event) => onUpdate("external_url", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" placeholder="https://..." />
            </label>
          ) : null}
          {item.storage_path ? (
            <div className="sm:col-span-2">
              <button type="button" onClick={async () => {
                const { data, error } = await supabase.storage.from(courseStorageBucket).createSignedUrl(item.storage_path, 60);
                if (error) { window.alert(error.message); return; }
                window.open(data.signedUrl, "_blank", "noopener,noreferrer");
              }} className="text-sm font-medium text-[var(--site-brand-primary-text)] underline-offset-4 hover:underline">Download current file</button>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            {["video", "audio", "document"].includes(item.content_type) ? (
              <label className="flex items-center gap-2 rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm text-[var(--site-text-muted)]">
                <input type="checkbox" checked={Boolean(item.allow_download)} onChange={(event) => onUpdate("allow_download", event.target.checked)} className="accent-[var(--site-brand-primary)]" /> Allow download
              </label>
            ) : null}
            <label className="flex items-center gap-2 rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm text-[var(--site-text-muted)]">
              <input type="checkbox" checked={Boolean(item.is_active)} onChange={(event) => onUpdate("is_active", event.target.checked)} className="accent-[var(--site-brand-primary)]" /> Visible to learners
            </label>
          </div>
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm text-[var(--site-text-muted)]">Text content</p>
            <SimpleEditor value={item.body || ""} onChange={(value) => onUpdate("body", value)} minHeightClass="min-h-[10rem]" />
          </div>
        </div>
      ) : null}
    </div>
  );
};

const CoursesTab = ({ state, actions }) => {
  const [editorView, setEditorView] = useState("details");
  const [expandedModuleIds, setExpandedModuleIds] = useState(() => new Set());
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [coursePageIndex, setCoursePageIndex] = useState(0);
  const [confirmation, setConfirmation] = useState(null);
  const [pendingLeave, setPendingLeave] = useState(null);
  const savedDraftRef = useRef(null);
  const pendingLeaveDialogRef = useRef(null);
  const confirmationDialogRef = useRef(null);
  const {
    courseItems,
    courseModules,
    courses,
    isSavingCourse,
    newCourseOfferingId,
    offerings,
    selectedCourse,
    selectedCourseId,
    uploadingTarget,
  } = state;
  const {
    addCourseItem,
    addCourseModule,
    createCourseForOffering,
    deleteCourseItem,
    deleteCourseModule,
    handleCourseMediaUpload,
    handleSaveCourse,
    registerCourseNavigationGuard,
    restoreCourseDraft,
    setNewCourseOfferingId,
    setSelectedCourseId,
    updateCourse,
    updateCourseItem,
    updateCourseModule,
  } = actions;

  const selectedItems = useMemo(() => selectedCourseId
    ? courseItems.filter((item) => item.course_id === selectedCourseId).sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
    : [], [courseItems, selectedCourseId]);
  const selectedModules = useMemo(() => selectedCourseId
    ? courseModules.filter((module) => module.course_id === selectedCourseId).sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
    : [], [courseModules, selectedCourseId]);
  const availableOfferings = offerings.filter((offering) => !courses.some((course) => course.offering_id === offering.id));
  const selectedOffering = offerings.find((offering) => offering.id === newCourseOfferingId);
  const courseDraft = useMemo(() => selectedCourse
    ? getCourseSnapshot(selectedCourse, selectedItems, selectedModules)
    : null, [selectedCourse, selectedItems, selectedModules]);
  const serializedDraft = JSON.stringify(courseDraft);
  const hasUnsavedChanges = Boolean(
    selectedCourseId &&
    savedDraftRef.current?.courseId === selectedCourseId &&
    savedDraftRef.current.serialized !== serializedDraft,
  );
  const filteredCourses = courses.filter((course) => {
    const productName = offerings.find((offering) => offering.id === course.offering_id)?.title || course.offering_id;
    return `${productName} ${course.title}`.toLowerCase().includes(searchTerm.trim().toLowerCase());
  });
  const coursePageSize = 10;
  const currentCoursePageIndex = Math.min(coursePageIndex, Math.max(0, Math.ceil(filteredCourses.length / coursePageSize) - 1));
  const paginatedCourses = filteredCourses.slice(currentCoursePageIndex * coursePageSize, (currentCoursePageIndex + 1) * coursePageSize);

  useEffect(() => {
    const dialog = pendingLeaveDialogRef.current;
    if (pendingLeave && dialog && !dialog.open) dialog.showModal();
    if (!pendingLeave && dialog?.open) dialog.close();
  }, [pendingLeave]);

  useEffect(() => {
    const dialog = confirmationDialogRef.current;
    if (confirmation && dialog && !dialog.open) dialog.showModal();
    if (!confirmation && dialog?.open) dialog.close();
  }, [confirmation]);

  useEffect(() => {
    setCoursePageIndex(0);
  }, [searchTerm]);

  useEffect(() => {
    if (!selectedCourseId || !courseDraft) return;
    savedDraftRef.current = { courseId: selectedCourseId, serialized: serializedDraft, data: courseDraft };
    setEditorView("details");
    setExpandedModuleIds(new Set());
    setExpandedItemId(null);
  }, [selectedCourseId]);

  const saveCourse = async () => {
    const saved = await handleSaveCourse();
    if (saved && selectedCourseId && courseDraft) {
      savedDraftRef.current = { courseId: selectedCourseId, serialized: serializedDraft, data: courseDraft };
    }
    return saved;
  };

  const requestLeave = (onLeave) => {
    if (hasUnsavedChanges) {
      setPendingLeave(() => onLeave);
    } else {
      onLeave();
    }
  };

  useEffect(() => {
    registerCourseNavigationGuard((onLeave) => requestLeave(onLeave));
    return () => registerCourseNavigationGuard(null);
  }, [registerCourseNavigationGuard, hasUnsavedChanges]);

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges]);

  const cancelCourseChanges = () => {
    const savedDraft = savedDraftRef.current;
    if (!savedDraft || savedDraft.courseId !== selectedCourseId) return;
    restoreCourseDraft(savedDraft.data);
    setExpandedModuleIds(new Set());
    setExpandedItemId(null);
  };

  const saveAndLeave = async () => {
    const saved = await saveCourse();
    if (saved && pendingLeave) {
      const leave = pendingLeave;
      setPendingLeave(null);
      leave();
    }
  };

  const discardAndLeave = () => {
    cancelCourseChanges();
    const leave = pendingLeave;
    setPendingLeave(null);
    leave?.();
  };

  const requestDeleteItem = (item) => setConfirmation({
    title: "Delete this lesson?",
    message: `“${item.title || "Untitled lesson"}” will be removed when you save the course. You can cancel the change before saving.`,
    confirmLabel: "Delete lesson",
    action: () => {
      deleteCourseItem(item.id);
      setExpandedItemId(null);
    },
  });

  const requestDeleteModule = (module) => {
    const lessonCount = selectedItems.filter((item) => item.module_id === module.id).length;
    setConfirmation({
      title: "Delete this module?",
      message: `${lessonCount} ${lessonCount === 1 ? "lesson will" : "lessons will"} become unassigned; they will not be deleted. The module is removed when you save, and you can cancel the change before saving.`,
      confirmLabel: "Delete module",
      action: () => {
        deleteCourseModule(module.id);
        setExpandedModuleIds(new Set());
        setExpandedItemId(null);
      },
    });
  };

  const handleConfirmation = async () => {
    const action = confirmation?.action;
    setConfirmation(null);
    await action?.();
  };

  const renderLesson = (item, index) => (
    <CourseLessonRow
      key={item.id}
      item={item}
      index={index}
      isExpanded={expandedItemId === item.id}
      modules={selectedModules}
      items={selectedItems}
      uploadingTarget={uploadingTarget}
      onDelete={() => requestDeleteItem(item)}
      onToggle={() => setExpandedItemId(expandedItemId === item.id ? null : item.id)}
      onUpdate={(field, value) => updateCourseItem(item.id, field, value)}
      onMove={(moduleId) => {
        updateCourseItem(item.id, "module_id", moduleId || null);
        if (moduleId) setExpandedModuleIds((previous) => new Set([...previous, moduleId]));
      }}
      onUpload={(event) => handleCourseMediaUpload?.(event, selectedCourse.id, item.id, updateCourseItem)}
    />
  );

  const renderModule = (module, moduleIndex, depth = 0) => {
    const moduleItems = selectedItems.filter((item) => item.module_id === module.id);
    const children = selectedModules.filter((candidate) => candidate.parent_module_id === module.id);
    const expanded = expandedModuleIds.has(module.id);
    const descendantIds = getDescendantModuleIds(module.id, selectedModules);
    const parentOptions = selectedModules.filter((candidate) => candidate.id !== module.id && !descendantIds.has(candidate.id));

    return (
      <section key={module.id} style={{ marginLeft: `${depth * 1.25}rem` }} className="overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.025]">
        <div className="flex items-center gap-1 px-2 sm:gap-2 sm:px-3">
          <button type="button" aria-expanded={expanded} onClick={() => { setExpandedModuleIds((previous) => { const next = new Set(previous); if (expanded) next.delete(module.id); else next.add(module.id); return next; }); setExpandedItemId(null); }} className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left">
            <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--site-text-muted)] transition-transform ${expanded ? "rotate-180" : ""}`} />
            <span className="truncate text-sm font-semibold text-[var(--site-text)]">{module.title || `Module ${moduleIndex + 1}`}</span>
            <span className="shrink-0 text-xs text-[var(--site-text-muted)]">{moduleItems.length} lessons · {children.length} submodules</span>
          </button>
          <button type="button" onClick={() => { const childId = addCourseModule(module.id); if (childId) setExpandedModuleIds((previous) => new Set([...previous, module.id, childId])); }} aria-label={`Add submodule to ${module.title || `module ${moduleIndex + 1}`}`} title="Add submodule" className="rounded-md p-2 text-[var(--site-text-muted)] transition hover:bg-[var(--site-brand-primary)]/10 hover:text-[var(--site-brand-primary-text)]">
            <FolderPlus className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => requestDeleteModule(module)} aria-label={`Delete ${module.title || `module ${moduleIndex + 1}`}`} title="Delete module" className="rounded-md p-2 text-[var(--site-text-muted)] transition hover:bg-[var(--site-brand-accent)]/10 hover:text-[var(--site-brand-accent-text)]"><Trash2 className="h-4 w-4" /></button>
        </div>
        {expanded ? (
          <div className="space-y-3 border-t border-[var(--site-border)] p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]"><span>Module title</span><input value={module.title || ""} onChange={(event) => updateCourseModule(module.id, "title", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" /></label>
              <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]"><span>Description</span><input value={module.description || ""} onChange={(event) => updateCourseModule(module.id, "description", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" /></label>
              <label className="space-y-1.5 text-sm text-[var(--site-text-muted)] sm:col-span-2">
                <span>Parent module</span>
                <select value={module.parent_module_id || ""} onChange={(event) => updateCourseModule(module.id, "parent_module_id", event.target.value || null)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none">
                  <option value="" className="bg-[var(--site-background)]">Top-level module</option>
                  {parentOptions.map((candidate) => <option key={candidate.id} value={candidate.id} className="bg-[var(--site-background)]">{getModulePath(candidate, selectedModules)}</option>)}
                </select>
              </label>
            </div>
            <div className="space-y-2 border-l border-[var(--site-border)] pl-3">
              {moduleItems.map((item) => renderLesson(item, selectedItems.indexOf(item)))}
              {!moduleItems.length ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--site-border)] px-3 py-4">
                  <p className="text-sm text-[var(--site-text-muted)]">No lessons in this module yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      const itemId = addCourseItem(module.id);
                      if (itemId) {
                        setExpandedModuleIds((previous) => new Set([...previous, module.id]));
                        setExpandedItemId(itemId);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--site-brand-primary)]/25 bg-[var(--site-brand-primary)]/10 px-3 py-2 text-sm font-medium text-[var(--site-brand-primary-text)] transition hover:bg-[var(--site-brand-primary)]/15"
                  >
                    <FilePlus2 className="h-4 w-4" /> Add lesson to this module
                  </button>
                </div>
              ) : null}
            </div>
            {children.length ? <div className="space-y-2 border-l border-[var(--site-border)] pl-3">{children.map((child, childIndex) => renderModule(child, childIndex, depth + 1))}</div> : null}
          </div>
        ) : null}
      </section>
    );
  };

  const requestCreateCourse = () => {
    if (!selectedOffering) return;
    setConfirmation({
      title: "Attach a course to this product?",
      message: `This creates a protected course linked to “${selectedOffering.title}”. Customers with access to the product can then access the course.`,
      confirmLabel: "Create course",
      action: createCourseForOffering,
    });
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]">
      {selectedCourse ? (
        <>
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--site-border)] px-5 py-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => requestLeave(() => setSelectedCourseId(""))} aria-label="Back to courses" title="Back to courses" className="rounded-lg border border-[var(--site-border)] p-2 text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)]">
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <button type="button" onClick={() => requestLeave(() => setSelectedCourseId(""))} className="text-xs text-[var(--site-text-muted)] transition hover:text-[var(--site-brand-primary-text)]">Courses</button>
                <h2 className="truncate text-lg font-semibold text-[var(--site-text)]">{selectedCourse.title || "Untitled course"}</h2>
                <p className="truncate text-xs text-[var(--site-text-muted)]">Product: {offerings.find((offering) => offering.id === selectedCourse.offering_id)?.title || selectedCourse.offering_id}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasUnsavedChanges ? <span className="mr-1 text-xs text-[var(--site-brand-accent-text)]">Unsaved changes</span> : <span className="mr-1 inline-flex items-center gap-1 text-xs text-[var(--site-brand-primary-text)]"><Check className="h-3.5 w-3.5" /> Saved</span>}
              <button type="button" onClick={cancelCourseChanges} disabled={!hasUnsavedChanges || isSavingCourse} className="rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm font-medium text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)] disabled:cursor-not-allowed disabled:opacity-35">Cancel changes</button>
              <button type="button" onClick={saveCourse} disabled={!hasUnsavedChanges || isSavingCourse} className="rounded-lg bg-[var(--site-brand-primary)] px-4 py-2 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-50">{isSavingCourse ? "Saving..." : "Save changes"}</button>
            </div>
          </header>

          <nav className="flex gap-1 border-b border-[var(--site-border)] px-5 sm:px-6" aria-label="Course workspace">
            {[{ id: "details", label: "Overview", icon: BookOpen }, { id: "curriculum", label: "Curriculum", icon: Layers3 }].map((view) => {
              const Icon = view.icon;
              const active = editorView === view.id;
              return (
                <button key={view.id} type="button" role="tab" aria-selected={active} onClick={() => setEditorView(view.id)} className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition ${active ? "border-[var(--site-brand-primary)] text-[var(--site-brand-primary-text)]" : "border-transparent text-[var(--site-text-muted)] hover:text-[var(--site-text)]"}`}>
                  <Icon className="h-4 w-4" />{view.label}
                  {view.id === "curriculum" ? <span className="text-xs text-[var(--site-text-muted)]">{selectedModules.length} modules · {selectedItems.length} lessons</span> : null}
                </button>
              );
            })}
          </nav>

          <div className="min-h-[420px] p-5 sm:p-6">
            {editorView === "details" ? (
              <div className="max-w-3xl space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-[var(--site-text)]">Course overview</h3>
                  <p className="mt-1 text-sm text-[var(--site-text-muted)]">Course content is protected and linked to the product shown above.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]">
                    <span>Course title</span>
                    <input value={selectedCourse.title || ""} onChange={(event) => updateCourse("title", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2.5 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" />
                  </label>
                  <label className="space-y-1.5 text-sm text-[var(--site-text-muted)]">
                    <span>Access duration</span>
                    <input type="number" min="1" value={selectedCourse.access_period_days || ""} onChange={(event) => updateCourse("access_period_days", event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2.5 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" placeholder="Lifetime access" />
                  </label>
                  <label className="flex items-center gap-3 rounded-lg border border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] px-3 py-3 text-sm text-[var(--site-text-muted)] sm:col-span-2">
                    <input type="checkbox" checked={Boolean(selectedCourse.is_active)} onChange={(event) => updateCourse("is_active", event.target.checked)} className="h-4 w-4 accent-[var(--site-brand-primary)]" />
                    <span><span className="block font-medium text-[var(--site-text-muted)]">Course active</span><span className="mt-0.5 block text-xs text-[var(--site-text-muted)]">Active courses can be accessed by eligible customers.</span></span>
                  </label>
                  <label className="space-y-1.5 text-sm text-[var(--site-text-muted)] sm:col-span-2">
                    <span>Description</span>
                    <textarea value={selectedCourse.description || ""} onChange={(event) => updateCourse("description", event.target.value)} rows={5} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2.5 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-7">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--site-text)]">Course curriculum</h3>
                    <p className="mt-1 text-sm text-[var(--site-text-muted)]">Organize lessons into modules, or leave a lesson unassigned.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => { setExpandedModuleIds(new Set()); setExpandedItemId(null); }} disabled={!expandedModuleIds.size && !expandedItemId} className="inline-flex items-center gap-2 rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm font-medium text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)] disabled:cursor-not-allowed disabled:opacity-35">
                      <ChevronsDownUp className="h-4 w-4" /> Collapse all
                    </button>
                      <button type="button" onClick={() => { const moduleId = addCourseModule(); if (moduleId) setExpandedModuleIds((previous) => new Set([...previous, moduleId])); }} className="inline-flex items-center gap-2 rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm font-medium text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)]">
                      <Plus className="h-4 w-4" /> Add module
                    </button>
                      <button type="button" onClick={() => { const itemId = addCourseItem(); if (itemId) { setExpandedItemId(itemId); setExpandedModuleIds(new Set()); } }} className="inline-flex items-center gap-2 rounded-lg bg-[var(--site-brand-primary)] px-3 py-2 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]">
                      <FilePlus2 className="h-4 w-4" /> Add lesson
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                    {selectedModules.filter((module) => !module.parent_module_id || !selectedModules.some((candidate) => candidate.id === module.parent_module_id)).map((module, index) => renderModule(module, index))}
                  {!selectedModules.length ? <p className="rounded-xl border border-dashed border-[var(--site-border)] px-4 py-4 text-sm text-[var(--site-text-muted)]">No modules yet. Add one to organize the curriculum, or keep lessons unassigned.</p> : null}
                </div>

                <section className="border-t border-[var(--site-border)] pt-5">
                  <h4 className="text-sm font-semibold text-[var(--site-text)]">Unassigned lessons</h4>
                  <p className="mt-1 text-xs text-[var(--site-text-muted)]">These lessons appear outside modules. Assign one from its module selector.</p>
                  <div className="mt-3 space-y-2">
                    {selectedItems.filter((item) => !item.module_id || !selectedModules.some((module) => module.id === item.module_id)).map((item) => renderLesson(item, selectedItems.indexOf(item)))}
                    {!selectedItems.some((item) => !item.module_id || !selectedModules.some((module) => module.id === item.module_id)) ? <p className="rounded-lg border border-dashed border-[var(--site-border)] px-3 py-4 text-sm text-[var(--site-text-muted)]">No unassigned lessons.</p> : null}
                  </div>
                </section>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--site-border)] px-5 py-4 sm:px-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--site-brand-primary-text)]">Learning library</p>
              <h2 className="mt-1 text-xl font-semibold text-[var(--site-text)]">Courses</h2>
              <p className="mt-1 text-sm text-[var(--site-text-muted)]">Each course is unlocked through its linked product.</p>
            </div>
            <p className="text-sm text-[var(--site-text-muted)]">{courses.length} {courses.length === 1 ? "course" : "courses"}</p>
          </header>

          <div className="grid gap-5 p-5 sm:p-6 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <label className="relative mb-3 block max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--site-text-muted)]" />
                <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search product or course" className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/30 py-2.5 pl-9 pr-3 text-sm text-[var(--site-text-muted)] placeholder:text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none" />
              </label>
              <div className="overflow-x-auto rounded-xl border border-[var(--site-border)]">
                <table className="w-full min-w-[560px] table-fixed text-left">
                  <thead className="bg-[var(--site-surface)]/[0.03] text-xs font-semibold uppercase tracking-wide text-[var(--site-text)]">
                    <tr><th className="w-[38%] px-4 py-3">Product</th><th className="w-[40%] px-4 py-3">Course content</th><th className="w-[22%] px-4 py-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {paginatedCourses.map((course) => {
                      const product = offerings.find((offering) => offering.id === course.offering_id);
                      const moduleCount = courseModules.filter((module) => module.course_id === course.id).length;
                      const lessonCount = courseItems.filter((item) => item.course_id === course.id).length;
                      return (
                        <tr key={course.id} tabIndex={0} onClick={() => setSelectedCourseId(course.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedCourseId(course.id); } }} className="cursor-pointer bg-transparent transition hover:bg-[var(--site-surface)]/[0.035] focus:bg-[var(--site-surface)]/[0.05] focus:outline-none">
                          <td className="px-4 py-3.5"><p className="truncate text-sm font-medium text-[var(--site-text-muted)]">{product?.title || course.offering_id}</p><p className="mt-1 truncate text-xs text-[var(--site-text-muted)]">{course.offering_id}</p></td>
                          <td className="min-w-0 overflow-hidden px-4 py-3.5"><button type="button" onClick={() => setSelectedCourseId(course.id)} className="block max-w-full truncate text-left text-sm text-[var(--site-text-muted)] hover:text-[var(--site-brand-primary-text)]" title={course.title}>{course.title || "Untitled course"}</button><p className="mt-1 truncate text-xs text-[var(--site-text-muted)]">{moduleCount} modules · {lessonCount} lessons</p></td>
                          <td className="overflow-hidden px-4 py-3.5"><span className={`inline-flex max-w-full items-center gap-1.5 truncate text-xs ${course.is_active ? "text-[var(--site-brand-primary-text)]" : "text-[var(--site-text-muted)]"}`}><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${course.is_active ? "bg-[var(--site-brand-primary)]" : "bg-[var(--site-surface)]/30"}`} />{course.is_active ? "Active" : "Inactive"}</span></td>
                        </tr>
                      );
                    })}
                    {!filteredCourses.length ? <tr><td colSpan={3} className="px-4 py-12 text-center"><p className="text-sm font-medium text-[var(--site-text-muted)]">{courses.length ? "No matching courses" : "No courses yet"}</p><p className="mt-1 text-xs text-[var(--site-text-muted)]">{courses.length ? "Try another product or course name." : "Attach a product to create its protected course."}</p></td></tr> : null}
                  </tbody>
                </table>
              </div>
              <TablePagination
                pageIndex={currentCoursePageIndex}
                pageSize={coursePageSize}
                totalItems={filteredCourses.length}
                onPageChange={setCoursePageIndex}
              />
            </div>

            <aside className="h-fit rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4">
              <p className="text-sm font-semibold text-[var(--site-text)]">Attach a product</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--site-text-muted)]">Create a protected course connected to a product already in your catalog.</p>
              <div className="mt-4 space-y-2">
                <select value={newCourseOfferingId} onChange={(event) => setNewCourseOfferingId(event.target.value)} className="w-full rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2.5 text-sm text-[var(--site-text-muted)]">
                  <option value="" className="bg-[var(--site-background)]">Choose an unlinked product</option>
                  {availableOfferings.map((offering) => <option key={offering.id} value={offering.id} className="bg-[var(--site-background)]">{offering.title}</option>)}
                  {!availableOfferings.length ? <option value="" disabled className="bg-[var(--site-background)]">{offerings.length ? "All products have courses" : "No products available"}</option> : null}
                </select>
                <button type="button" onClick={requestCreateCourse} disabled={!selectedOffering || isSavingCourse} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--site-brand-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-50">
                  <Plus className="h-4 w-4" /> Create course
                </button>
              </div>
            </aside>
          </div>
        </>
      )}

      {pendingLeave ? (
        <dialog ref={pendingLeaveDialogRef} onCancel={(event) => { event.preventDefault(); setPendingLeave(null); }} className="fixed inset-0 z-[90] m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-[var(--site-background)]/70">
          <section aria-labelledby="course-unsaved-title" className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><h3 id="course-unsaved-title" className="text-lg font-semibold text-[var(--site-text)]">Unsaved course changes</h3><p className="mt-2 text-sm leading-relaxed text-[var(--site-text-muted)]">Save your edits before leaving, discard them, or stay in the course workspace.</p></div>
              <button type="button" onClick={() => setPendingLeave(null)} aria-label="Close" className="rounded-md p-1.5 text-[var(--site-text-muted)] hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setPendingLeave(null)} className="rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm text-[var(--site-text-muted)] hover:bg-[var(--site-surface)]/5">Stay</button>
              <button type="button" onClick={discardAndLeave} className="rounded-lg border border-[var(--site-brand-accent)]/25 px-3 py-2 text-sm text-[var(--site-brand-accent-text)] hover:bg-[var(--site-brand-accent)]/10">Discard changes</button>
              <button type="button" onClick={saveAndLeave} disabled={isSavingCourse} className="rounded-lg bg-[var(--site-brand-primary)] px-3 py-2 text-sm font-semibold text-[var(--site-on-primary)] hover:bg-[var(--site-brand-primary)] disabled:opacity-50">{isSavingCourse ? "Saving..." : "Save and leave"}</button>
            </div>
          </section>
        </dialog>
      ) : null}

      {confirmation ? (
        <dialog ref={confirmationDialogRef} onCancel={(event) => { event.preventDefault(); setConfirmation(null); }} className="fixed inset-0 z-[90] m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-[var(--site-background)]/70">
          <section aria-labelledby="course-confirm-title" className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div><h3 id="course-confirm-title" className="text-lg font-semibold text-[var(--site-text)]">{confirmation.title}</h3><p className="mt-2 text-sm leading-relaxed text-[var(--site-text-muted)]">{confirmation.message}</p></div>
              <button type="button" onClick={() => setConfirmation(null)} aria-label="Cancel" className="rounded-md p-1.5 text-[var(--site-text-muted)] hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmation(null)} className="rounded-lg border border-[var(--site-border)] px-3 py-2 text-sm text-[var(--site-text-muted)] hover:bg-[var(--site-surface)]/5">Cancel</button>
              <button type="button" onClick={handleConfirmation} className={`rounded-lg px-3 py-2 text-sm font-semibold ${confirmation.confirmLabel?.startsWith("Delete") ? "bg-[var(--site-brand-accent)] text-[var(--site-on-accent)] hover:bg-[var(--site-brand-accent)]" : "bg-[var(--site-brand-primary)] text-[var(--site-on-primary)] hover:bg-[var(--site-brand-primary)]"}`}>{confirmation.confirmLabel}</button>
            </div>
          </section>
        </dialog>
      ) : null}
    </section>
  );
};

export default CoursesTab;
