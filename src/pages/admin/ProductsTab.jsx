import { useState, useMemo, useEffect, useRef } from "react";
import { SimpleEditor } from "../../components/tiptap-templates/simple/simple-editor";
import AdminInfoHint from "./AdminInfoHint";
import ImageUploader from "@/components/ui/ImageUploader";
import { ctaTypeOptions, fulfillmentModeMeta, fulfillmentModeOptions, offeringModeMeta } from "./catalogAdminConfig";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  X,
  ExternalLink,
  Layers,
  FolderKanban,
  Check,
  AlertTriangle,
  Package,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Globe,
  FileText,
  Settings2,
} from "lucide-react";

const STORAGE_KEY_COLUMNS = "admin_products_visible_cols_v1";

const defaultVisibleColumns = {
  category: true,
  price: true,
  deliveryMode: true,
  status: true,
};

const ProductsTab = ({ state, actions }) => {
  const {
    editor,
    isCreatingOffering,
    isCreatingSection,
    isDeletingOffering,
    isSavingOffering,
    isSavingSection,
    newOffering,
    newSection,
    offerings,
    sections,
    sectionsById,
    selectedModeMeta,
    selectedOfferingId,
    selectedSection,
    selectedSectionId,
    showNewOfferingForm,
    uploadingTarget,
  } = state;

  const {
    handleCreateOffering,
    handleCreateSection,
    handleDeleteOffering,
    handleHeroImageUpload,
    handleOfferingDeliveryUpload,
    handleOfferingImageUpload,
    handleSaveOffering,
    handleSaveSection,
    handleTogglePublishOffering,
    setSelectedOfferingId,
    setSelectedSectionId,
    setShowNewOfferingForm,
    updateEditor,
    updateNewOffering,
    updateNewSection,
    updateSectionEditor,
  } = actions;

  // Local UI filters, search, and modal states
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSectionId, setFilterSectionId] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all"); // 'all' | 'live' | 'draft'
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [showNewSectionInModal, setShowNewSectionInModal] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [statusChangeCandidate, setStatusChangeCandidate] = useState(null);

  // Column visibility selector with localStorage persistence
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_COLUMNS);
      return stored ? { ...defaultVisibleColumns, ...JSON.parse(stored) } : defaultVisibleColumns;
    } catch {
      return defaultVisibleColumns;
    }
  });
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const columnPickerRef = useRef(null);

  const toggleColumn = (colKey) => {
    setVisibleColumns((prev) => {
      const next = { ...prev, [colKey]: !prev[colKey] };
      try {
        localStorage.setItem(STORAGE_KEY_COLUMNS, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Close column picker on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (columnPickerRef.current && !columnPickerRef.current.contains(e.target)) {
        setShowColumnPicker(false);
      }
    };
    if (showColumnPicker) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showColumnPicker]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset pagination to page 1 on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterSectionId, filterStatus, pageSize]);

  // Filtered offerings list for Master Table
  const filteredOfferings = useMemo(() => {
    return offerings.filter((offering) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = offering.title?.toLowerCase().includes(query);
        const matchesSubtitle = offering.subtitle?.toLowerCase().includes(query);
        const matchesId = offering.id?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesSubtitle && !matchesId) return false;
      }
      if (filterSectionId !== "all" && offering.section_id !== filterSectionId) {
        return false;
      }
      if (filterStatus === "live" && !offering.is_active) return false;
      if (filterStatus === "draft" && offering.is_active) return false;

      return true;
    });
  }, [offerings, searchQuery, filterSectionId, filterStatus]);

  // Pagination computations
  const totalItems = filteredOfferings.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedOfferings = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return filteredOfferings.slice(startIdx, startIdx + pageSize);
  }, [filteredOfferings, currentPage, pageSize]);

  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalItems);

  // Summary statistics
  const liveCount = useMemo(() => offerings.filter((o) => o.is_active).length, [offerings]);
  const draftCount = offerings.length - liveCount;

  // Unified Drawer target (either editing existing product or creating new product)
  const isCreateMode = Boolean(showNewOfferingForm);
  const isDrawerOpen = isCreateMode || Boolean(editor);
  const drawerOffering = isCreateMode ? newOffering : editor;
  const drawerUpdater = isCreateMode ? updateNewOffering : updateEditor;
  const drawerModeMeta = offeringModeMeta[drawerOffering?.cta_type || "checkout"] || offeringModeMeta.checkout;

  // Reset or pre-fill new offering when opening create mode
  const openAddProductDrawer = () => {
    const defaultSection = filterSectionId !== "all" ? filterSectionId : sections[0]?.id || "";
    updateNewOffering("section_id", defaultSection);
    updateNewOffering("title", "");
    updateNewOffering("subtitle", "");
    updateNewOffering("price_usd", "");
    updateNewOffering("sale_discount_value", "");
    updateNewOffering("sale_badge_type", "percent");
    updateNewOffering("external_url", "");
    updateNewOffering("cta_type", "checkout");
    updateNewOffering("fulfillment_mode", "digital");
    updateNewOffering("digital_delivery_type", "download");
    updateNewOffering("summary", "");
    updateNewOffering("long_description", "");
    updateNewOffering("image_url", "");
    updateNewOffering("image_alt", "");
    updateNewOffering("delivery_url", "");
    updateNewOffering("reading_email_body", "");
    updateNewOffering("access_expiry_days", "");
    updateNewOffering("duration_minutes", 60);
    updateNewOffering("booking_cta_label", "Book now");
    updateNewOffering("action_link", "");
    updateNewOffering("checkout_fallback_message", "");
    updateNewOffering("cta_label", "");
    setSelectedOfferingId("");
    setShowNewOfferingForm(true);
  };

  const closeDrawer = () => {
    setShowNewOfferingForm(false);
    setSelectedOfferingId("");
  };

  return (
    <section className="space-y-6">
      {/* Top Banner & Quick Stats */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 shadow-lg">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">
              <Package className="h-3.5 w-3.5" />
              Products Studio
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--site-text)] sm:text-3xl">
              Storefront Products & Offerings
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--site-text-muted)]">
              Browse, search, and manage customer-facing products, digital downloads, bookings, and pricing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-3 text-center sm:px-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--site-text)]">Total</p>
                <p className="mt-1 text-xl font-bold text-[var(--site-text)]">{offerings.length}</p>
              </div>
              <div className="mx-4 w-px bg-[var(--site-surface)]/10" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">Live</p>
                <p className="mt-1 text-xl font-bold text-[var(--site-brand-primary-text)]">{liveCount}</p>
              </div>
              <div className="mx-4 w-px bg-[var(--site-surface)]/10" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--site-text)]">Drafts</p>
                <p className="mt-1 text-xl font-bold text-[var(--site-text)]">{draftCount}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowCategoriesModal(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-4 py-2.5 text-sm font-semibold text-[var(--site-text)] transition hover:border-[var(--site-border)] hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-text)]"
                title="Manage product categories, descriptions, and hero banners"
              >
                <Settings2 className="h-4 w-4 text-[var(--site-brand-primary-text)]" />
                Manage Categories
                <span className="rounded-full bg-[var(--site-surface)]/10 px-2 py-0.5 text-xs text-[var(--site-text-muted)]">
                  {sections.length}
                </span>
              </button>

              <button
                type="button"
                onClick={openAddProductDrawer}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--site-brand-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--site-on-primary)] shadow-lg transition hover:bg-[var(--site-brand-primary)] active:scale-95"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Add Product
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter & Column Selector Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/30 p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--site-text-muted)]" />
          <input
            type="text"
            placeholder="Search products by title, subtitle, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 py-2 pl-10 pr-4 text-sm text-[var(--site-text-muted)] placeholder-white/35 transition focus:border-[var(--site-brand-primary)]/60 focus:outline-none focus:ring-1 focus:ring-[var(--site-brand-primary)]/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--site-text-muted)] hover:text-[var(--site-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--site-text-muted)]">Category:</span>
            <select
              value={filterSectionId}
              onChange={(e) => setFilterSectionId(e.target.value)}
              className="rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-xs font-medium text-[var(--site-text-muted)] transition focus:border-[var(--site-brand-primary)]/60 focus:outline-none"
            >
              <option value="all" className="bg-[var(--site-background)]">All Categories ({offerings.length})</option>
              {sections.map((s) => {
                const count = offerings.filter((o) => o.section_id === s.id).length;
                return (
                  <option key={s.id} value={s.id} className="bg-[var(--site-background)]">
                    {s.title} ({count})
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={() => setShowCategoriesModal(true)}
              title="Configure categories & hero banners"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-2.5 py-2 text-xs font-medium text-[var(--site-brand-primary-text)] transition hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-brand-accent-text)]"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Manage</span>
            </button>
          </div>

          {/* Status Filter Pills */}
          <div className="flex rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-1">
            {[
              { id: "all", label: "All" },
              { id: "live", label: "Live" },
              { id: "draft", label: "Draft" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${filterStatus === tab.id
                  ? "bg-[var(--site-brand-primary)] text-[var(--site-on-primary)] shadow-sm"
                  : "text-[var(--site-text-muted)] hover:text-[var(--site-text)]"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Column Visibility Selector Dropdown */}
          <div className="relative" ref={columnPickerRef}>
            <button
              type="button"
              onClick={() => setShowColumnPicker((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-3 py-2 text-xs font-semibold text-[var(--site-text)] transition hover:border-[var(--site-border)] hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-text)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--site-brand-primary-text)]" />
              Columns
            </button>

            {showColumnPicker && (
              <div className="absolute right-0 z-30 mt-2 w-48 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)] p-3 shadow-2xl backdrop-blur-md">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--site-text)]">Visible Columns</p>
                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--site-text-muted)] hover:text-[var(--site-text)]">
                    <input
                      type="checkbox"
                      checked={visibleColumns.category}
                      onChange={() => toggleColumn("category")}
                      className="rounded border-[var(--site-border)] bg-[var(--site-background)]/40 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]"
                    />
                    Category
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--site-text-muted)] hover:text-[var(--site-text)]">
                    <input
                      type="checkbox"
                      checked={visibleColumns.price}
                      onChange={() => toggleColumn("price")}
                      className="rounded border-[var(--site-border)] bg-[var(--site-background)]/40 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]"
                    />
                    Price
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--site-text-muted)] hover:text-[var(--site-text)]">
                    <input
                      type="checkbox"
                      checked={visibleColumns.deliveryMode}
                      onChange={() => toggleColumn("deliveryMode")}
                      className="rounded border-[var(--site-border)] bg-[var(--site-background)]/40 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]"
                    />
                    Delivery Mode
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--site-text-muted)] hover:text-[var(--site-text)]">
                    <input
                      type="checkbox"
                      checked={visibleColumns.status}
                      onChange={() => toggleColumn("status")}
                      className="rounded border-[var(--site-border)] bg-[var(--site-background)]/40 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]"
                    />
                    Status
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Master Products Table with RIGID Fixed Column Layout */}
      <div className="overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 shadow-xl backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left text-sm">
            {/* Rigid Fixed Colgroup Definition */}
            <colgroup>
              <col className="w-[300px]" />
              {visibleColumns.category && <col className="w-[170px]" />}
              {visibleColumns.price && <col className="w-[140px]" />}
              {visibleColumns.deliveryMode && <col className="w-[190px]" />}
              {visibleColumns.status && <col className="w-[130px]" />}
              <col className="w-[140px]" />
            </colgroup>

            <thead className="border-b border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] text-xs font-semibold uppercase tracking-wider text-[var(--site-text)]">
              <tr>
                <th scope="col" className="px-5 py-3.5 truncate">Product</th>
                {visibleColumns.category && <th scope="col" className="px-4 py-3.5 truncate">Category</th>}
                {visibleColumns.price && <th scope="col" className="px-4 py-3.5 truncate">Price</th>}
                {visibleColumns.deliveryMode && <th scope="col" className="px-4 py-3.5 truncate">Delivery Mode</th>}
                {visibleColumns.status && <th scope="col" className="px-4 py-3.5 truncate">Status</th>}
                <th scope="col" className="px-5 py-3.5 text-right truncate">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginatedOfferings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-[var(--site-text-muted)]">
                    <p className="font-semibold text-[var(--site-text)]">No products found</p>
                    <p className="mt-1 text-xs text-[var(--site-text-muted)]">
                      {searchQuery || filterSectionId !== "all" || filterStatus !== "all"
                        ? "Try clearing or adjusting your search filters above."
                        : "Click 'Add Product' above to create your first offering."}
                    </p>
                    {(searchQuery || filterSectionId !== "all" || filterStatus !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setFilterSectionId("all");
                          setFilterStatus("all");
                        }}
                        className="mt-3 rounded-xl border border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 px-3 py-1.5 text-xs font-medium text-[var(--site-brand-primary-text)] transition hover:bg-[var(--site-brand-primary)]/20"
                      >
                        Reset filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedOfferings.map((offering) => {
                  const modeMeta = offeringModeMeta[offering.cta_type || "checkout"] || offeringModeMeta.checkout;
                  const sectionTitle = sectionsById[offering.section_id]?.title || offering.section_id;

                  return (
                    <tr
                      key={offering.id}
                      className="group transition-colors hover:bg-[var(--site-surface)]/[0.02]"
                    >
                      {/* Product Thumbnail & Title (Rigid w-[300px]) */}
                      <td className="px-5 py-4 overflow-hidden">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40">
                            {offering.image_url ? (
                              <img
                                src={offering.image_url}
                                alt={offering.image_alt || offering.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[var(--site-text)]">
                                <Package className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <button type="button" onClick={() => { setShowNewOfferingForm(false); setSelectedSectionId(offering.section_id); setSelectedOfferingId(offering.id); }} className="block max-w-full truncate text-left font-semibold text-[var(--site-text)] transition hover:text-[var(--site-brand-primary-text)]" title={`Edit ${offering.title}`}>
                              {offering.title}
                            </button>
                            <p className="truncate text-xs text-[var(--site-text-muted)]" title={offering.subtitle || offering.id}>
                              {offering.subtitle || offering.summary || offering.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category (Rigid w-[170px]) */}
                      {visibleColumns.category && (
                        <td className="px-4 py-4 text-xs overflow-hidden">
                          <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-2.5 py-1 font-medium text-[var(--site-text-muted)] truncate" title={sectionTitle}>
                            <Layers className="h-3 w-3 shrink-0 text-[var(--site-brand-primary-text)]" />
                            <span className="truncate">{sectionTitle}</span>
                          </span>
                        </td>
                      )}

                      {/* Price (Rigid w-[140px]) */}
                      {visibleColumns.price && (
                        <td className="px-4 py-4 text-xs font-semibold text-[var(--site-text)] overflow-hidden">
                          {offering.external_url ? (
                            <span className="rounded-lg border border-[var(--site-brand-accent)]/30 bg-[var(--site-brand-accent)]/10 px-2.5 py-1 text-[var(--site-brand-accent-text)]">
                              External Link
                            </span>
                          ) : offering.price_usd && offering.price_usd !== "0" ? (
                            <span className="rounded-lg border border-[var(--site-brand-primary)]/20 bg-[var(--site-brand-primary)]/10 px-2.5 py-1 text-[var(--site-brand-primary-text)]">
                              ${offering.price_usd} USD
                            </span>
                          ) : (
                            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-600 dark:text-emerald-400">
                              Free
                            </span>
                          )}
                        </td>
                      )}

                      {/* Delivery Mode (Rigid w-[190px]) */}
                      {visibleColumns.deliveryMode && (
                        <td className="px-4 py-4 text-xs overflow-hidden">
                          <div className="flex flex-col gap-1 items-start max-w-full">
                            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider truncate ${modeMeta.badgeClass}`}>
                              {modeMeta.label}
                            </span>
                            <span className="text-[11px] text-[var(--site-text-muted)] capitalize truncate max-w-full">
                              {offering.fulfillment_mode || "digital"}
                              {offering.fulfillment_mode === "digital" && offering.digital_delivery_type ? ` (${offering.digital_delivery_type})` : ""}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Status Toggle Switch (Direct In-Table Toggle with Confirmation Guard) */}
                      {visibleColumns.status && (
                        <td className="px-4 py-4 text-xs overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setStatusChangeCandidate({
                              offering,
                              nextStatus: !offering.is_active,
                            })}
                            title={offering.is_active ? "Click to unpublish (draft)" : "Click to publish live"}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold uppercase tracking-wider transition ${offering.is_active
                              ? "border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/15 text-[var(--site-brand-primary-text)] hover:border-[var(--site-brand-accent)]/50 hover:bg-[var(--site-brand-accent)]/15 hover:text-[var(--site-brand-accent-text)]"
                              : "border-[var(--site-border)] bg-[var(--site-surface)]/5 text-[var(--site-text-muted)] hover:border-[var(--site-brand-primary)]/50 hover:bg-[var(--site-brand-primary)]/15 hover:text-[var(--site-text)]"
                              }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${offering.is_active ? "bg-[var(--site-brand-primary)] shadow-lg" : "bg-[var(--site-surface)]/30"
                                }`}
                            />
                            {offering.is_active ? "Live" : "Draft"}
                          </button>
                        </td>
                      )}

                      {/* Actions (Rigid w-[140px]) */}
                      <td className="px-5 py-4 text-right overflow-hidden">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewOfferingForm(false);
                              setSelectedSectionId(offering.section_id);
                              setSelectedOfferingId(offering.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-3 py-1.5 text-xs font-semibold text-[var(--site-text)] transition hover:border-[var(--site-brand-primary)]/40 hover:bg-[var(--site-brand-primary)]/10 hover:text-[var(--site-brand-primary-text)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteCandidate(offering)}
                            className="inline-flex items-center justify-center rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-1.5 text-[var(--site-text-muted)] transition hover:border-[var(--site-brand-accent)]/40 hover:bg-[var(--site-brand-accent)]/10 hover:text-[var(--site-brand-accent-text)]"
                            title="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer Controls */}
        <div className="flex flex-col gap-3 border-t border-[var(--site-border)] bg-[var(--site-surface)]/[0.02] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-xs text-[var(--site-text-muted)]">
            <span>
              Showing <strong className="text-[var(--site-text-muted)]">{startIndex}</strong> to <strong className="text-[var(--site-text-muted)]">{endIndex}</strong> of <strong className="text-[var(--site-text-muted)]">{totalItems}</strong> products
            </span>
            <div className="flex items-center gap-1.5 border-l border-[var(--site-border)] pl-3">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-lg border border-[var(--site-border)] bg-[var(--site-background)]/40 px-2 py-1 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
              >
                <option value={10} className="bg-[var(--site-background)]">10</option>
                <option value={25} className="bg-[var(--site-background)]">25</option>
                <option value={50} className="bg-[var(--site-background)]">50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-3 py-1.5 text-xs font-semibold text-[var(--site-text)] transition hover:bg-[var(--site-surface)]/10 disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>

            <span className="px-2 text-xs font-semibold text-[var(--site-text)]">
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-3 py-1.5 text-xs font-semibold text-[var(--site-text)] transition hover:bg-[var(--site-surface)]/10 disabled:pointer-events-none disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* UNIFIED SLIDE-OVER DRAWER: Used for both Add Product & Edit Product       */}
      {/* ========================================================================= */}
      {isDrawerOpen && drawerOffering && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[var(--site-background)]/60 backdrop-blur-sm transition-opacity"
            onClick={closeDrawer}
          />

          <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
            <div className="w-screen max-w-2xl border-l border-[var(--site-border)] bg-[var(--site-background)] shadow-2xl flex flex-col justify-between">
              {/* Drawer Header */}
              <div className="border-b border-[var(--site-border)] px-6 py-5">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 pr-4">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${drawerModeMeta.badgeClass}`}>
                        {drawerModeMeta.label}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${isCreateMode
                        ? "border-[var(--site-brand-accent)]/30 bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)]"
                        : drawerOffering.is_active
                          ? "border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]"
                          : "border-[var(--site-border)] text-[var(--site-text-muted)]"
                        }`}>
                        {isCreateMode ? "New Product" : drawerOffering.is_active ? "Published Live" : "Draft"}
                      </span>
                    </div>
                    <h3 className="mt-2 truncate text-xl font-bold text-[var(--site-text)]">
                      {isCreateMode ? "Create New Product" : drawerOffering.title || "Untitled Product"}
                    </h3>
                    {!isCreateMode && (
                      <p className="truncate font-mono text-xs text-[var(--site-text-muted)]">ID: {drawerOffering.id}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="rounded-full border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-2 text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-text)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Drawer Body - Scrollable Form (100% of fields for both Add & Edit) */}
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                {/* 1. Basic Information */}
                <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/30 p-4 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">Basic Information</p>

                  <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                    <span>Product Title *</span>
                    <input
                      value={drawerOffering.title || ""}
                      onChange={(e) => drawerUpdater("title", e.target.value)}
                      className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      placeholder="e.g. 1-on-1 Breakthrough Session"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Category / Type *</span>
                      <select
                        value={drawerOffering.section_id || selectedSectionId || sections[0]?.id || ""}
                        onChange={(e) => drawerUpdater("section_id", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      >
                        {sections.map((s) => (
                          <option key={s.id} value={s.id} className="bg-[var(--site-background)]">
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        Display Price (USD)
                        <AdminInfoHint text="Enter price in USD. Enter 0 or leave empty for a free product/lead magnet." />
                      </span>
                      <input
                        value={drawerOffering.price_usd ?? ""}
                        onChange={(e) => drawerUpdater("price_usd", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        placeholder="e.g. 150 or 0 for Free"
                      />
                    </label>
                  </div>

                  <div className="rounded-xl border border-[var(--site-brand-accent)]/25 bg-[var(--site-brand-accent)]/5 p-4 space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--site-text)]">Sale offer <span className="font-normal text-[var(--site-text-muted)]">(optional)</span></p>
                      <p className="mt-1 text-xs text-[var(--site-text-muted)]">Set a discount from the regular price. Clear it to end the offer.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Discount {drawerOffering.sale_badge_type === "amount" ? "Amount (USD)" : "Percent"}</span>
                        <input type="number" min="0.01" max={drawerOffering.sale_badge_type === "amount" ? undefined : "99.99"} step="0.01" value={drawerOffering.sale_discount_value ?? ""} onChange={(e) => drawerUpdater("sale_discount_value", e.target.value)} className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text)] focus:border-[var(--site-brand-primary)] focus:outline-none" placeholder={drawerOffering.sale_badge_type === "amount" ? "e.g. 15" : "e.g. 10"} aria-describedby="sale-price-help" />
                      </label>
                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Ribbon shows</span>
                        <select value={drawerOffering.sale_badge_type || "percent"} onChange={(e) => drawerUpdater("sale_badge_type", e.target.value)} className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text)] focus:border-[var(--site-brand-primary)] focus:outline-none">
                          <option value="percent">Percent off</option>
                          <option value="amount">Amount off (USD)</option>
                        </select>
                      </label>
                    </div>
                    <p id="sale-price-help" className="text-xs text-[var(--site-text-muted)]">Discount is taken from the regular price, and checkout updates when you save. A $100 product with 10% off becomes $90.</p>
                  </div>

                  <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      3rd-Party External URL (Optional)
                      <AdminInfoHint text="e.g. SuperProfile or external platform link. If entered, clicking this product in the catalog will directly open this link in a new tab." />
                    </span>
                    <input
                      value={drawerOffering.external_url || ""}
                      onChange={(e) => drawerUpdater("external_url", e.target.value)}
                      className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      placeholder="https://superprofile.bio/... (leave empty for regular on-site products)"
                    />
                  </label>

                  <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                    <span>Subtitle</span>
                    <input
                      value={drawerOffering.subtitle || ""}
                      onChange={(e) => drawerUpdater("subtitle", e.target.value)}
                      className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      placeholder="Short tagline shown below title"
                    />
                  </label>
                </div>

                {/* 2. Storefront Copy & Media */}
                <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/30 p-4 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">Storefront Copy & Media</p>

                  <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      Summary
                      <AdminInfoHint text="Shown on offer cards and reused as the opening copy on the detail page." />
                    </span>
                    <textarea
                      value={drawerOffering.summary || ""}
                      onChange={(e) => drawerUpdater("summary", e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      placeholder="Brief 1-2 sentence overview of what this offer is..."
                    />
                  </label>

                  <div className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      Long Description
                      <AdminInfoHint text="Use this for the detailed story, transformation, curriculum, or delivery explanation." />
                    </span>
                    <SimpleEditor
                      value={drawerOffering.long_description || ""}
                      onChange={(value) => drawerUpdater("long_description", value)}
                      minHeightClass="min-h-[10rem]"
                      placeholder="Write the full description with formatting, bullet points, etc..."
                    />
                  </div>

                  {/* Product Image */}
                  <div className="space-y-2 border-t border-[var(--site-border)] pt-3">
                    <span className="text-xs text-[var(--site-text-muted)]">Product Image</span>
                    <div className="flex flex-wrap items-center gap-3">
                      <ImageUploader
                        label={uploadingTarget === "offering-image" ? "Uploading..." : "Upload product image"}
                        disabled={uploadingTarget === "offering-image"}
                        onPick={handleOfferingImageUpload}
                      />
                      {drawerOffering.image_url ? (
                        <a
                          href={drawerOffering.image_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[var(--site-brand-primary-text)] underline-offset-4 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Preview current image
                        </a>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2">
                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Image URL</span>
                        <input
                          value={drawerOffering.image_url || ""}
                          onChange={(e) => drawerUpdater("image_url", e.target.value)}
                          className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-1.5 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Image Alt Text</span>
                        <input
                          value={drawerOffering.image_alt || ""}
                          onChange={(e) => drawerUpdater("image_alt", e.target.value)}
                          className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-1.5 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* 3. Sales & Fulfillment Modes */}
                <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/30 p-4 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">Sales & Fulfillment</p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Sales Mode</span>
                      <select
                        value={drawerOffering.cta_type || "checkout"}
                        onChange={(e) => drawerUpdater("cta_type", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      >
                        {ctaTypeOptions.map((opt) => (
                          <option key={opt.value} value={opt.value} className="bg-[var(--site-background)]">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Fulfilment Mode</span>
                      <select
                        value={drawerOffering.fulfillment_mode || "digital"}
                        onChange={(e) => drawerUpdater("fulfillment_mode", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      >
                        {fulfillmentModeOptions.map((opt) => (
                          <option key={opt.value} value={opt.value} className="bg-[var(--site-background)]">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-3 text-xs text-[var(--site-text-muted)]">
                    {fulfillmentModeMeta[drawerOffering.fulfillment_mode || "digital"]?.description}
                  </div>

                  {/* Digital Delivery Configuration */}
                  {drawerOffering.fulfillment_mode === "digital" && (
                    <div className="rounded-xl border border-[var(--site-brand-accent)]/20 bg-[var(--site-brand-accent)]/5 p-4 space-y-3">
                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Digital Product Type</span>
                        <select
                          value={drawerOffering.digital_delivery_type || "download"}
                          onChange={(e) => drawerUpdater("digital_delivery_type", e.target.value)}
                          className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        >
                          <option value="download" className="bg-[var(--site-background)]">Download file or external link</option>
                          <option value="course" className="bg-[var(--site-background)]">Course access (requires linked course)</option>
                        </select>
                      </label>

                      {drawerOffering.digital_delivery_type === "download" ? (
                        <div className="space-y-2">
                          <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                            <span>External Delivery URL</span>
                            <input
                              value={drawerOffering.delivery_url || ""}
                              onChange={(e) => drawerUpdater("delivery_url", e.target.value)}
                              className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                              placeholder="https://..."
                            />
                          </label>
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-3 py-1.5 text-xs font-semibold text-[var(--site-text)] hover:bg-[var(--site-surface)]/10">
                              <input
                                type="file"
                                className="hidden"
                                onChange={handleOfferingDeliveryUpload}
                                disabled={uploadingTarget === "offering-delivery"}
                              />
                              {uploadingTarget === "offering-delivery" ? "Uploading file..." : "Upload delivery file"}
                            </label>
                            {drawerOffering.delivery_url && (
                              <a
                                href={drawerOffering.delivery_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-[var(--site-brand-primary-text)] underline hover:text-[var(--site-brand-accent-text)]"
                              >
                                View current delivery file
                              </a>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--site-text-muted)]">
                          To publish, ensure an active course is linked to this product in the Courses tab.
                        </p>
                      )}

                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Access Expiry (Days, optional)</span>
                        <input
                          type="number"
                          min="1"
                          value={drawerOffering.access_expiry_days || ""}
                          onChange={(e) => drawerUpdater("access_expiry_days", e.target.value)}
                          className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          placeholder="No expiry (unlimited)"
                        />
                      </label>
                    </div>
                  )}

                  {/* Reading Configuration */}
                  {drawerOffering.fulfillment_mode === "reading" && (
                    <div className="rounded-xl border border-[var(--site-brand-accent)]/20 bg-[var(--site-brand-accent)]/5 p-4 space-y-2">
                      <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Reading Email Body (Plain Text)</span>
                        <textarea
                          value={drawerOffering.reading_email_body || ""}
                          onChange={(e) => drawerUpdater("reading_email_body", e.target.value)}
                          rows={6}
                          className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          placeholder="This text is automatically sent in the branded reading email after payment..."
                        />
                      </label>
                    </div>
                  )}

                  {/* Booking Sync Configuration */}
                  {drawerOffering.cta_type === "booking" && (
                    <div className="rounded-xl border border-[var(--site-brand-primary)]/20 bg-[var(--site-brand-primary)]/5 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">Cal.com Booking Sync</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${drawerOffering.booking_status === "synced"
                          ? "bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)] border border-[var(--site-brand-primary)]/20"
                          : "bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)] border border-[var(--site-brand-accent)]/20"
                          }`}>
                          {drawerOffering.booking_status || "Pending sync"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                          <span>Booking CTA Label</span>
                          <input
                            value={drawerOffering.booking_cta_label || ""}
                            onChange={(e) => drawerUpdater("booking_cta_label", e.target.value)}
                            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                            placeholder="Book session"
                          />
                        </label>
                        <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                          <span>Duration (Minutes)</span>
                          <input
                            type="number"
                            min="15"
                            step="15"
                            value={drawerOffering.duration_minutes ?? 60}
                            onChange={(e) => drawerUpdater("duration_minutes", e.target.value)}
                            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          />
                        </label>
                      </div>

                      {drawerOffering.booking_url ? (
                        <div className="rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/30 p-2.5 text-xs">
                          <p className="text-[var(--site-text-muted)]">Cal.com event URL:</p>
                          <a
                            href={drawerOffering.booking_url}
                            target="_blank"
                            rel="noreferrer"
                            className="break-all font-mono text-[var(--site-brand-primary-text)] underline"
                          >
                            {drawerOffering.booking_url}
                          </a>
                        </div>
                      ) : null}

                      {drawerOffering.booking_last_error ? (
                        <p className="text-xs text-[var(--site-brand-accent-text)]">
                          Sync error: {drawerOffering.booking_last_error}
                        </p>
                      ) : null}
                    </div>
                  )}

                  {/* Fallback Support & Details */}
                  <div className="space-y-3 border-t border-[var(--site-border)] pt-3">
                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Legacy Button Label (Optional)</span>
                      <input
                        value={drawerOffering.cta_label || ""}
                        onChange={(e) => drawerUpdater("cta_label", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        placeholder="Buy now"
                      />
                    </label>

                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Fallback Support Link</span>
                      <input
                        value={drawerOffering.action_link || ""}
                        onChange={(e) => drawerUpdater("action_link", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        placeholder="mailto:support@example.com"
                      />
                    </label>

                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Fallback Helper Message</span>
                      <textarea
                        value={drawerOffering.checkout_fallback_message || ""}
                        onChange={(e) => drawerUpdater("checkout_fallback_message", e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        placeholder="Message shown if automatic checkout is unavailable."
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="border-t border-[var(--site-border)] bg-[var(--site-background)]/60 px-6 py-4 backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-4 py-2 text-sm font-semibold text-[var(--site-text)] transition hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-text)]"
                  >
                    Cancel
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        let saved;
                        if (isCreateMode) {
                          saved = await handleCreateOffering({ publishVersion: false });
                        } else {
                          saved = await handleSaveOffering({ publishVersion: false });
                        }
                        if (saved) closeDrawer();
                      }}
                      disabled={isCreateMode ? isCreatingOffering : isSavingOffering}
                      className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/10 px-4 py-2 text-sm font-semibold text-[var(--site-text)] shadow-sm transition hover:bg-[var(--site-surface)]/15 disabled:opacity-50"
                    >
                      {isCreateMode
                        ? isCreatingOffering ? "Creating Draft..." : "Create as Draft"
                        : isSavingOffering ? "Saving..." : "Save Draft"}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        let saved;
                        if (isCreateMode) {
                          saved = await handleCreateOffering({ publishVersion: true });
                        } else {
                          saved = await handleSaveOffering({ publishVersion: true });
                        }
                        if (saved) closeDrawer();
                      }}
                      disabled={isCreateMode ? isCreatingOffering : isSavingOffering}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--site-brand-primary)] px-5 py-2 text-sm font-semibold text-[var(--site-on-primary)] shadow-lg transition hover:bg-[var(--site-brand-primary)] disabled:opacity-50"
                    >
                      <Check className="h-4 w-4 stroke-[2.5]" />
                      {isCreateMode
                        ? isCreatingOffering ? "Publishing..." : "Create & Publish Live"
                        : isSavingOffering ? "Publishing..." : "Publish Live"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Manage Categories / Types                                          */}
      {/* ========================================================================= */}
      {showCategoriesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[var(--site-background)]/70 backdrop-blur-sm"
            onClick={() => setShowCategoriesModal(false)}
          />
          <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)] shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--site-border)] px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-[var(--site-text)]">Manage Product Categories & Types</h3>
                <p className="text-xs text-[var(--site-text-muted)]">Edit category titles, descriptions, and hero banners</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoriesModal(false)}
                className="rounded-full border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-1.5 text-[var(--site-text-muted)] hover:text-[var(--site-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Split Content: Category List on left, Selected Category Editor on right */}
            <div className="grid flex-1 overflow-hidden grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)]">
              {/* Left Column: Categories List */}
              <div className="border-b border-[var(--site-border)] md:border-b-0 md:border-r p-4 overflow-y-auto space-y-2 bg-[var(--site-background)]/20">
                <button
                  type="button"
                  onClick={() => setShowNewSectionInModal((prev) => !prev)}
                  className="w-full mb-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 py-2 text-xs font-semibold text-[var(--site-brand-primary-text)] hover:bg-[var(--site-brand-primary)]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {showNewSectionInModal ? "Cancel New Type" : "Add Product Type"}
                </button>

                {sections.map((section) => {
                  const isSelected = !showNewSectionInModal && section.id === selectedSectionId;
                  const count = offerings.filter((o) => o.section_id === section.id).length;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        setSelectedSectionId(section.id);
                        setShowNewSectionInModal(false);
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 text-left text-xs font-medium transition flex items-center justify-between ${isSelected
                        ? "bg-[var(--site-brand-primary)]/15 text-[var(--site-brand-primary-text)] border border-[var(--site-brand-primary)]/30"
                        : "text-[var(--site-text-muted)] hover:bg-[var(--site-surface)]/5 hover:text-[var(--site-text)] border border-transparent"
                        }`}
                    >
                      <span className="truncate">{section.title}</span>
                      <span className="rounded-full bg-[var(--site-surface)]/10 px-2 py-0.5 text-[10px] text-[var(--site-text-muted)]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Editor Form */}
              <div className="p-6 overflow-y-auto space-y-5">
                {showNewSectionInModal ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[var(--site-border)] pb-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">New Product Type</p>
                      <button
                        type="button"
                        onClick={() => setShowNewSectionInModal(false)}
                        className="text-xs text-[var(--site-text-muted)] hover:text-[var(--site-text)]"
                      >
                        Cancel
                      </button>
                    </div>

                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Type Title *</span>
                      <input
                        value={newSection.title}
                        onChange={(e) => updateNewSection("title", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                        placeholder="e.g. Coaching"
                      />
                    </label>

                    <div className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Description</span>
                      <SimpleEditor
                        value={newSection.description}
                        onChange={(val) => updateNewSection("description", val)}
                        minHeightClass="min-h-[8rem]"
                        placeholder="Short description for this category..."
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleCreateSection}
                      disabled={isCreatingSection}
                      className="rounded-xl bg-[var(--site-brand-primary)] px-4 py-2 text-xs font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:opacity-50"
                    >
                      {isCreatingSection ? "Creating..." : "Save Product Type"}
                    </button>
                  </div>
                ) : selectedSection ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--site-brand-primary-text)]">
                        Editing: {selectedSection.title}
                      </p>
                      <label className="inline-flex items-center gap-2 text-xs text-[var(--site-text-muted)]">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedSection.is_active)}
                          onChange={(e) => updateSectionEditor("is_active", e.target.checked)}
                          className="rounded border-[var(--site-border)] bg-[var(--site-background)]/40 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]"
                        />
                        Active Category
                      </label>
                    </div>

                    <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Category Title</span>
                      <input
                        value={selectedSection.title || ""}
                        onChange={(e) => updateSectionEditor("title", e.target.value)}
                        className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                      />
                    </label>

                    <div className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                      <span>Description</span>
                      <SimpleEditor
                        value={selectedSection.description || ""}
                        onChange={(val) => updateSectionEditor("description", val)}
                        minHeightClass="min-h-[8rem]"
                        placeholder="Description for this category..."
                      />
                    </div>

                    {/* Hero Section Banner Settings */}
                    <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/30 p-4 space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--site-text)]">Category Hero Banner</p>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                          <span>Hero Title</span>
                          <input
                            value={selectedSection.hero_title || ""}
                            onChange={(e) => updateSectionEditor("hero_title", e.target.value)}
                            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-1.5 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          />
                        </label>
                        <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                          <span>Hero Subtitle</span>
                          <input
                            value={selectedSection.hero_subtitle || ""}
                            onChange={(e) => updateSectionEditor("hero_subtitle", e.target.value)}
                            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-1.5 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          />
                        </label>
                      </div>

                      <div className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                        <span>Hero Description</span>
                        <SimpleEditor
                          value={selectedSection.hero_description || ""}
                          onChange={(val) => updateSectionEditor("hero_description", val)}
                          minHeightClass="min-h-[8rem]"
                          placeholder="Hero copy..."
                        />
                      </div>

                      <div className="space-y-2 border-t border-[var(--site-border)] pt-2">
                        <span className="text-xs text-[var(--site-text-muted)]">Hero Image</span>
                        <div className="flex items-center gap-3">
                          <ImageUploader
                            label={uploadingTarget === "hero-image" ? "Uploading..." : "Upload hero image"}
                            disabled={uploadingTarget === "hero-image"}
                            onPick={handleHeroImageUpload}
                          />
                          {selectedSection.hero_image_url && (
                            <a
                              href={selectedSection.hero_image_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-[var(--site-brand-primary-text)] underline"
                            >
                              View image
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                          <span>CTA Label</span>
                          <input
                            value={selectedSection.hero_cta_label || ""}
                            onChange={(e) => updateSectionEditor("hero_cta_label", e.target.value)}
                            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-1.5 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          />
                        </label>
                        <label className="block space-y-1 text-xs text-[var(--site-text-muted)]">
                          <span>CTA Link</span>
                          <input
                            value={selectedSection.hero_cta_href || ""}
                            onChange={(e) => updateSectionEditor("hero_cta_href", e.target.value)}
                            className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-1.5 text-xs text-[var(--site-text-muted)] focus:border-[var(--site-brand-primary)] focus:outline-none"
                          />
                        </label>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveSection}
                      disabled={isSavingSection}
                      className="rounded-xl bg-[var(--site-brand-primary)] px-5 py-2 text-xs font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:opacity-50"
                    >
                      {isSavingSection ? "Saving..." : "Save Category Changes"}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--site-text-muted)]">Select a category on the left to edit its details.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Status Change Confirmation Guard                                    */}
      {/* ========================================================================= */}
      {statusChangeCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[var(--site-background)]/70 backdrop-blur-sm"
            onClick={() => setStatusChangeCandidate(null)}
          />
          <div className="relative w-full max-w-md rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)] p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className={`rounded-xl p-2.5 border ${statusChangeCandidate.nextStatus
                ? "bg-[var(--site-brand-primary)]/10 border-[var(--site-brand-primary)]/20 text-[var(--site-brand-primary-text)]"
                : "bg-[var(--site-brand-accent)]/10 border-[var(--site-brand-accent)]/20 text-[var(--site-brand-accent-text)]"
                }`}>
                {statusChangeCandidate.nextStatus ? (
                  <Globe className="h-5 w-5" />
                ) : (
                  <FileText className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-[var(--site-text)]">
                  {statusChangeCandidate.nextStatus ? "Publish Product Live?" : "Set Product to Draft?"}
                </h3>
                <p className="text-xs text-[var(--site-text-muted)]">Status change confirmation</p>
              </div>
            </div>

            <p className="mt-4 text-sm text-[var(--site-text-muted)] leading-relaxed">
              Are you sure you want to {statusChangeCandidate.nextStatus ? "publish" : "unpublish"}{" "}
              <strong className="text-[var(--site-text-muted)] font-semibold">"{statusChangeCandidate.offering.title}"</strong>?
            </p>

            <div className="mt-3 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] p-3 text-xs text-[var(--site-text-muted)] space-y-1">
              {statusChangeCandidate.nextStatus ? (
                <>
                  <p>• This product will immediately become visible to visitors on your storefront.</p>
                  <p>• Customers will be able to proceed through checkout or booking.</p>
                </>
              ) : (
                <>
                  <p>• This product will be hidden from storefront visitors.</p>
                  <p>• Existing customer purchases and past records remain completely safe and untouched.</p>
                </>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setStatusChangeCandidate(null)}
                className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-4 py-2 text-xs font-semibold text-[var(--site-text)] hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-text)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { offering, nextStatus } = statusChangeCandidate;
                  setStatusChangeCandidate(null);
                  await handleTogglePublishOffering(offering.id, !nextStatus);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold shadow transition ${statusChangeCandidate.nextStatus
                  ? "bg-[var(--site-brand-primary)] text-[var(--site-on-primary)] hover:bg-[var(--site-brand-primary)]"
                  : "bg-[var(--site-brand-accent)] text-[var(--site-on-accent)] hover:bg-[var(--site-brand-accent)]"
                  }`}
              >
                {statusChangeCandidate.nextStatus ? "Yes, Publish Live" : "Yes, Set to Draft"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Delete Product Confirmation                                        */}
      {/* ========================================================================= */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[var(--site-background)]/70 backdrop-blur-sm"
            onClick={() => setDeleteCandidate(null)}
          />
          <div className="relative w-full max-w-md rounded-3xl border border-[var(--site-brand-accent)]/20 bg-[var(--site-background)] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-[var(--site-brand-accent-text)]">
              <div className="rounded-xl bg-[var(--site-brand-accent)]/10 p-2 border border-[var(--site-brand-accent)]/20">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-[var(--site-text)]">Delete Product?</h3>
            </div>

            <p className="mt-3 text-sm text-[var(--site-text-muted)]">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-[var(--site-text)]">"{deleteCandidate.title}"</span>?
            </p>

            <div className="mt-3 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] p-3 text-xs text-[var(--site-text-muted)] space-y-1">
              <p>• Removes this product and its checkout configuration.</p>
              <p>• If customer purchases exist for this product, the database will block deletion. In that case, simply set it to <strong>Draft</strong> instead.</p>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-4 py-2 text-xs font-semibold text-[var(--site-text)] hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-text)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingOffering}
                onClick={async () => {
                  const deleted = await handleDeleteOffering(deleteCandidate.id);
                  if (deleted) {
                    setDeleteCandidate(null);
                  }
                }}
                className="rounded-xl bg-[var(--site-brand-accent)] px-4 py-2 text-xs font-semibold text-[var(--site-on-accent)] shadow transition hover:bg-[var(--site-brand-accent)] disabled:opacity-50"
              >
                {isDeletingOffering ? "Deleting..." : "Delete Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProductsTab;
