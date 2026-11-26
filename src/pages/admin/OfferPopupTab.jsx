import { useEffect, useState } from "react";
import { Eye, Save, Trash2 } from "lucide-react";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { useToast } from "@/context/ToastContext";
import ImageUploader from "@/components/ui/ImageUploader";
import { uploadWebPImage } from "@/lib/imageUtils";
import { supabase } from "@/supabase-client";
import { globalContentTable, storageBucket } from "./catalogAdminHelpers";

const defaultPopup = {
  enabled: false,
  title: "",
  message: "",
  ctaLabel: "Explore the offer",
  ctaHref: "/buy",
  imageUrl: "",
};

const isSafeOfferHref = (value) => {
  const href = value.trim();
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

const OfferPopupTab = () => {
  const { settings, refreshSettings } = useSiteSettings();
  const toast = useToast();
  const [popup, setPopup] = useState(defaultPopup);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    if (settings?.currentOfferPopup) {
      setPopup({ ...defaultPopup, ...settings.currentOfferPopup });
    }
  }, [settings?.currentOfferPopup]);

  const updatePopup = (key, value) => setPopup((previous) => ({ ...previous, [key]: value }));

  const handleImagePick = async (file, uploadError) => {
    if (uploadError) {
      toast.error(uploadError.message);
      return;
    }
    if (!file) return;
    setIsUploadingImage(true);
    try {
      const imageUrl = await uploadWebPImage({ file, pageType: "offer-popup", pageId: "current", bucket: storageBucket });
      if (!imageUrl) throw new Error("Image upload did not return a URL.");
      updatePopup("imageUrl", imageUrl);
      toast.success("Offer image uploaded. Save the popup to publish it.");
    } catch (error) {
      toast.error(error?.message || "Unable to upload the offer image.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const savePopup = async (event) => {
    event.preventDefault();
    if (popup.enabled && !popup.title.trim()) {
      toast.error("Add an offer title before enabling the popup.");
      return;
    }
    if (popup.enabled && !isSafeOfferHref(popup.ctaHref)) {
      toast.error("Use a site-relative path or an http/https offer URL.");
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from(globalContentTable)
        .update({
          current_offer_popup_enabled: Boolean(popup.enabled),
          current_offer_popup_title: popup.title.trim(),
          current_offer_popup_message: popup.message.trim(),
          current_offer_popup_cta_label: popup.ctaLabel.trim() || "Explore the offer",
          current_offer_popup_cta_href: popup.ctaHref.trim() || "/buy",
          current_offer_popup_image_url: popup.imageUrl.trim(),
        })
        .eq("id", 1)
        .select("id")
        .single();
      if (error) throw error;
      await refreshSettings({ throwOnError: true });
      toast.success(popup.enabled ? "Offer popup saved and enabled." : "Offer popup disabled.");
    } catch (error) {
      toast.error(error?.message || "Unable to save the offer popup.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5 sm:p-7">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--site-brand-primary-text)]">Promotions</p>
        <h2 className="mt-2 text-2xl font-semibold text-[var(--site-text)]">Current offer popup</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--site-text-muted)]">
          The popup appears on public pages on each visit. Closing it minimizes it to a corner button; visitors can hide it for the rest of the day.
        </p>
      </header>

      <form onSubmit={savePopup} className="space-y-5">
        <label className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4">
          <span>
            <span className="block text-sm font-semibold text-[var(--site-text)]">Enable current offer popup</span>
            <span className="mt-1 block text-sm text-[var(--site-text-muted)]">Show this offer across public storefront pages.</span>
          </span>
          <input type="checkbox" role="switch" checked={popup.enabled} onChange={(event) => updatePopup("enabled", event.target.checked)} className="h-5 w-5 accent-[var(--site-brand-primary)]" />
        </label>

        <label className="block space-y-1.5 text-sm font-medium text-[var(--site-text)]">
          <span>Offer title</span>
          <input value={popup.title} onChange={(event) => updatePopup("title", event.target.value)} maxLength={140} className="min-h-11 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 text-sm text-[var(--site-text)]" placeholder="Your next step starts here" />
        </label>

        <div className="space-y-2 text-sm font-medium text-[var(--site-text)]">
          <span className="block">Offer image</span>
          <p className="text-xs font-normal text-[var(--site-text-muted)]">Upload an image to feature in the offer popup (max 5 MB).</p>
          {popup.imageUrl ? (
            <div className="flex flex-wrap items-center gap-3">
              <img src={popup.imageUrl} alt="Offer preview" className="h-24 w-40 rounded-xl border border-[var(--site-border)] object-cover" />
              <button type="button" onClick={() => updatePopup("imageUrl", "")} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--site-border)] px-4 text-sm text-[var(--site-text)] hover:bg-[var(--site-surface)]">
                <Trash2 className="h-4 w-4" /> Remove image
              </button>
            </div>
          ) : <ImageUploader onPick={handleImagePick} disabled={isUploadingImage || isSaving} backgroundRemovalUrl={null} label={isUploadingImage ? "Uploading..." : "Upload image"} />}
        </div>

        <label className="block space-y-1.5 text-sm font-medium text-[var(--site-text)]">
          <span>Offer details</span>
          <textarea value={popup.message} onChange={(event) => updatePopup("message", event.target.value)} maxLength={800} rows={4} className="w-full resize-y rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2.5 text-sm leading-relaxed text-[var(--site-text)]" placeholder="Share what is included and who this offer is for." />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm font-medium text-[var(--site-text)]">
            <span>Button label</span>
            <input value={popup.ctaLabel} onChange={(event) => updatePopup("ctaLabel", event.target.value)} maxLength={48} className="min-h-11 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 text-sm text-[var(--site-text)]" />
          </label>
          <label className="block space-y-1.5 text-sm font-medium text-[var(--site-text)]">
            <span>Offer URL</span>
            <input type="text" value={popup.ctaHref} onChange={(event) => updatePopup("ctaHref", event.target.value)} maxLength={500} className="min-h-11 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 text-sm text-[var(--site-text)]" placeholder="/buy or https://example.com" />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--site-border)] pt-5">
          <p className="text-xs text-[var(--site-text-muted)]">Dismissal lasts until the visitor’s local calendar day changes.</p>
          <button type="submit" disabled={isSaving} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-50">
            {popup.enabled ? <Eye className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {isSaving ? "Saving..." : "Save popup"}
          </button>
        </div>
      </form>
    </section>
  );
};

export default OfferPopupTab;
