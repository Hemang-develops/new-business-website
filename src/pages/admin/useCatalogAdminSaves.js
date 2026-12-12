import { useState } from "react";
import { supabase } from "../../supabase-client";
import { parseUsdAmount, parseUsdPrice } from "../../services/pricing";
import {
  defaultCalcomHostId,
  checkoutConfigsTable,
  brandSettingsTable,
  themeSettingsTable,
  footerSettingsTable,
  faqSettingsTable,
  fromLines,
  globalContentTable,
  offeringsTable,
  reviewsTable,
  sectionsTable,
  siteLinksTable,
  siteSectionItemsTable,
  siteSectionsTable,
  slugify,
} from "./catalogAdminHelpers";

const formatUsdAmount = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

const buildCheckoutConfig = ({ id, title, priceUsd }) => {
  const unitAmount = Math.round(priceUsd * 100);
  const amount = formatUsdAmount(priceUsd);
  return {
    name: title || id,
    defaultCurrency: "usd",
    successPath: `/buy/${id}/status/success`,
    cancelPath: `/buy/${id}/status/cancel`,
    currencies: {
      usd: {
        label: `Pay ${amount} USD`,
        amount,
        unitAmount,
        mode: "payment",
      },
    },
    productId: id,
  };
};

const assertNoError = (error) => {
  if (error) {
    throw error;
  }
};

const persistCheckoutConfig = async ({ id, title, priceUsd, enabled }) => {
  if (!enabled) {
    const { error } = await supabase.from(checkoutConfigsTable).delete().eq("product_id", id);
    if (error) {
      throw error;
    }
    return null;
  }

  const config = buildCheckoutConfig({ id, title, priceUsd });
  const { error } = await supabase
    .from(checkoutConfigsTable)
    .upsert({ product_id: id, config, updated_at: new Date().toISOString() });
  if (error) {
    throw error;
  }
  return config;
};

const getSalePrice = (regularPrice, discountValue, discountType) => {
  const raw = String(discountValue || "").trim();
  if (!raw) return null;
  const discount = parseUsdAmount(raw);
  if (discount == null) {
    throw new Error("Enter a discount with up to two decimal places.");
  }
  const salePrice = discountType === "amount"
    ? Math.round((regularPrice - discount) * 100) / 100
    : Math.round((regularPrice * (1 - discount / 100)) * 100) / 100;
  if (!Number.isFinite(discount) || discount <= 0 || salePrice <= 0 || salePrice >= regularPrice || (discountType !== "amount" && discount >= 100)) {
    throw new Error("Discount must leave a sale price above $0 and below the regular price.");
  }
  return salePrice;
};

const getFreeProductError = ({ isFreeProduct, fulfillmentMode, digitalDeliveryType, deliveryUrl, courses, offeringId, requireReady }) => {
  if (!isFreeProduct) return null;
  if (fulfillmentMode !== "digital") return "Free local products must use digital fulfillment.";
  if (!requireReady) return null;
  if (digitalDeliveryType === "course") {
    return courses.some((course) => course.offering_id === offeringId && course.is_active)
      ? null
      : "Link an active course before saving this free product.";
  }
  return String(deliveryUrl || "").trim() ? null : "Add a download URL before saving this free product.";
};

export default function useCatalogAdminSaves({
  editor,
  courses,
  getSectionIdForOffering,
  globalEditor,
  newOffering,
  newSection,
  offerings,
  refreshSettings,
  reviewsEditor,
  savedReviewsSnapshot,
  sections,
  selectedOfferingId,
  selectedSection,
  selectedSectionId,
  setNewOffering,
  setNewSection,
  setOfferings,
  setReviewSaveSummary,
  setSavedReviewsSnapshot,
  setSections,
  setSelectedOfferingId,
  setSelectedSectionId,
  setShowNewOfferingForm,
  setShowNewSectionForm,
  setStatus,
  siteSettingsEditor,
}) {
  const [isSavingSection, setIsSavingSection] = useState(false);
  const [isSavingOffering, setIsSavingOffering] = useState(false);
  const [isDeletingOffering, setIsDeletingOffering] = useState(false);
  const [isSavingGlobal, setIsSavingGlobal] = useState(false);
  const [isSavingSite, setIsSavingSite] = useState(false);
  const [isSavingFaqs, setIsSavingFaqs] = useState(false);
  const [isSavingCommentsEnabled, setIsSavingCommentsEnabled] = useState(false);
  const [isSavingReviews, setIsSavingReviews] = useState(false);
  const [isCreatingSection, setIsCreatingSection] = useState(false);
  const [isCreatingOffering, setIsCreatingOffering] = useState(false);

  const syncBookingOffering = async (payload) => {
    const { data, error } = await supabase.functions.invoke("sync-booking-offering", {
      body: payload,
    });

    if (error) {
      return {
        booking_status: "failed",
        booking_last_error: error.message || "Unable to sync booking with Cal.com.",
      };
    }

    return data || {
      booking_status: "failed",
      booking_last_error: "Booking sync returned an empty response.",
    };
  };

  const handleSaveOffering = async ({ publishVersion = false } = {}) => {
    if (!editor) {
      return false;
    }
    setIsSavingOffering(true);
    setStatus({ type: "idle", message: "" });
    try {
      const hasExternalUrl = Boolean(String(editor.external_url || "").trim());
      const rawPrice = String(editor.price_usd || "").trim();
      const isFreeProduct = !hasExternalUrl && (!rawPrice || parseUsdAmount(rawPrice) === 0 || rawPrice.toLowerCase() === "free");
      const ctaType = editor.cta_type === "booking" ? "booking" : "checkout";
      const fulfillmentMode = editor.fulfillment_mode || "digital";
      const bookingEnabled = !hasExternalUrl && ctaType === "booking";
      const checkoutEnabled = !hasExternalUrl && !isFreeProduct && (ctaType === "checkout" || bookingEnabled);
      const priceUsd = parseUsdPrice(editor.price_usd);
      const shouldPublish = Boolean(publishVersion);
      if (!hasExternalUrl && !isFreeProduct && priceUsd == null) {
        setStatus({ type: "error", message: "Add a USD price, enter 0 for a free product, or provide an external URL." });
        return false;
      }
      const salePriceUsd = !hasExternalUrl && !isFreeProduct && priceUsd != null
        ? getSalePrice(priceUsd, editor.sale_discount_value, editor.sale_badge_type)
        : null;
      if (!hasExternalUrl && !["digital", "booking", "reading"].includes(fulfillmentMode)) {
        setStatus({ type: "error", message: "Choose a fulfillment mode before saving the product." });
        return false;
      }
      const freeProductError = getFreeProductError({
        isFreeProduct,
        fulfillmentMode,
        digitalDeliveryType: editor.digital_delivery_type || "download",
        deliveryUrl: editor.delivery_url,
        courses,
        offeringId: editor.id,
        requireReady: shouldPublish,
      });
      if (freeProductError) {
        setStatus({ type: "error", message: freeProductError });
        return false;
      }
      if (!hasExternalUrl && !isFreeProduct && shouldPublish && fulfillmentMode === "digital") {
        if (editor.digital_delivery_type === "course") {
          if (!courses.some((course) => course.offering_id === editor.id && course.is_active)) {
            setStatus({ type: "error", message: "Link an active course before publishing this digital product." });
            return false;
          }
        } else if (!String(editor.delivery_url || "").trim()) {
          setStatus({ type: "error", message: "Add a download URL before publishing this digital product." });
          return false;
        }
      }
      if (!hasExternalUrl && !isFreeProduct && shouldPublish && fulfillmentMode === "reading" && !String(editor.reading_email_body || "").trim()) {
        setStatus({ type: "error", message: "Add the reading email body before publishing this reading product." });
        return false;
      }
      const nextVersion = publishVersion
        ? Number(editor.fulfillment_version || 1) + 1
        : Number(editor.fulfillment_version || 1);
      const basePayload = {
        id: editor.id,
        section_id: editor.section_id,
        sort_order: Number(editor.sort_order || 0),
        is_active: Boolean(publishVersion),
        title: editor.title || "",
        subtitle: editor.subtitle || null,
        summary: editor.summary || null,
        long_description: editor.long_description || null,
        price_usd: isFreeProduct ? "0" : (priceUsd == null ? null : String(priceUsd)),
        sale_price_usd: salePriceUsd,
        sale_badge_type: salePriceUsd == null ? null : (editor.sale_badge_type === "amount" ? "amount" : "percent"),
        external_url: editor.external_url ? String(editor.external_url).trim() : null,
        cta_type: ctaType,
        fulfillment_mode: fulfillmentMode,
        digital_delivery_type: fulfillmentMode === "digital" ? editor.digital_delivery_type || "download" : null,
        delivery_url: fulfillmentMode === "digital" ? editor.delivery_url || null : null,
        reading_email_body: fulfillmentMode === "reading" ? editor.reading_email_body || null : null,
        access_expiry_days: editor.access_expiry_days ? Number(editor.access_expiry_days) : null,
        fulfillment_version: nextVersion,
        cta_label: editor.cta_label || null,
        action_link: editor.action_link || null,
        checkout_fallback_message: editor.checkout_fallback_message || null,
        image_url: editor.image_url || null,
        image_alt: editor.image_alt || null,
        booking_enabled: bookingEnabled,
        booking_provider: bookingEnabled ? "calcom" : null,
        booking_status: "pending",
        booking_external_id: editor.booking_external_id || null,
        booking_url: bookingEnabled ? editor.booking_url || null : null,
        booking_cta_label: bookingEnabled ? editor.booking_cta_label || null : null,
        duration_minutes: bookingEnabled ? Number(editor.duration_minutes || 60) : null,
        session_format: bookingEnabled ? "google-meet" : null,
        host_id: bookingEnabled ? editor.host_id || defaultCalcomHostId || null : null,
        booking_last_error: null,
      };

      const { error: offeringError } = await supabase.from(offeringsTable).upsert(basePayload);
      if (offeringError) {
        throw offeringError;
      }
      await persistCheckoutConfig({
        id: editor.id,
        title: editor.title || "",
        priceUsd: salePriceUsd ?? priceUsd,
        enabled: checkoutEnabled,
      });

      let syncedFields = {
        booking_status: basePayload.booking_status,
        booking_external_id: basePayload.booking_external_id,
        booking_url: basePayload.booking_url,
        booking_provider: basePayload.booking_provider,
        booking_last_error: null,
      };

      if (bookingEnabled || editor.booking_external_id) {
        const bookingSyncResult = await syncBookingOffering({
          id: editor.id,
          title: editor.title || "",
          summary: editor.summary || "",
          is_active: Boolean(editor.is_active),
          cta_type: ctaType,
          booking_enabled: bookingEnabled,
          booking_provider: "calcom",
          booking_external_id: editor.booking_external_id || null,
          duration_minutes: bookingEnabled ? Number(editor.duration_minutes || 60) : null,
          session_format: bookingEnabled ? "google-meet" : null,
          host_id: bookingEnabled ? editor.host_id || defaultCalcomHostId || null : null,
        });

        syncedFields = {
          booking_status: bookingSyncResult.booking_status || "failed",
          booking_external_id: bookingSyncResult.booking_external_id || null,
          booking_url: bookingSyncResult.booking_url || null,
          booking_provider: bookingEnabled ? "calcom" : null,
          booking_last_error: bookingSyncResult.booking_last_error || null,
        };

        const { error: syncPersistError } = await supabase
          .from(offeringsTable)
          .update({
            booking_status: syncedFields.booking_status,
            booking_external_id: syncedFields.booking_external_id,
            booking_url: syncedFields.booking_url,
            booking_provider: syncedFields.booking_provider,
            booking_last_error: syncedFields.booking_last_error,
            booking_last_synced_at: syncedFields.booking_status === "synced" ? new Date().toISOString() : null,
          })
          .eq("id", editor.id);

        if (syncPersistError) {
          throw syncPersistError;
        }
      }

      setOfferings((prev) =>
        prev.map((entry) =>
          entry.id === editor.id
            ? {
                ...entry,
                ...basePayload,
                ...syncedFields,
              }
            : entry,
        ),
      );
      setSelectedSectionId(editor.section_id);
      setStatus({
        type: syncedFields.booking_status === "failed" ? "error" : "success",
        message:
          syncedFields.booking_status === "failed"
            ? syncedFields.booking_last_error || "Product saved, but booking sync failed."
            : bookingEnabled
              ? "Product and booking synced successfully."
              : "Product saved successfully.",
      });
      return true;
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to save product." });
      return false;
    } finally {
      setIsSavingOffering(false);
    }
  };

  const handleSaveSection = async () => {
    if (!selectedSection) {
      return;
    }

    setIsSavingSection(true);
    setStatus({ type: "idle", message: "" });
    try {
      const payload = {
        id: selectedSection.id,
        title: selectedSection.title || "",
        description: selectedSection.description || null,
        cta_label: selectedSection.cta_label || null,
        action_link: selectedSection.action_link || null,
        checkout_fallback_message: selectedSection.checkout_fallback_message || null,
        purchase_label: selectedSection.purchase_label || null,
        purchase_link: selectedSection.purchase_link || null,
        manual_support_label: selectedSection.manual_support_label || null,
        manual_support_link: selectedSection.manual_support_link || null,
        payment_methods: fromLines(selectedSection.paymentMethodsText),
        hero_title: selectedSection.hero_title || null,
        hero_subtitle: selectedSection.hero_subtitle || null,
        hero_description: selectedSection.hero_description || null,
        hero_image_url: selectedSection.hero_image_url || null,
        hero_cta_label: selectedSection.hero_cta_label || null,
        hero_cta_href: selectedSection.hero_cta_href || null,
        sort_order: Number(selectedSection.sort_order || 0),
        is_active: Boolean(selectedSection.is_active),
      };

      const { error } = await supabase.from(sectionsTable).upsert(payload);
      if (error) {
        throw error;
      }

      setSections((prev) =>
        prev.map((section) =>
          section.id === selectedSectionId
            ? {
                ...section,
                ...payload,
                paymentMethodsText: selectedSection.paymentMethodsText,
              }
            : section,
        ),
      );
      setStatus({ type: "success", message: "Product type saved successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to save product type." });
    } finally {
      setIsSavingSection(false);
    }
  };

  const handleCreateSection = async () => {
    const title = newSection.title.trim();
    if (!title) {
      setStatus({ type: "error", message: "Add a product type title first." });
      return;
    }

    setIsCreatingSection(true);
    setStatus({ type: "idle", message: "" });

    try {
      const baseId = slugify(title) || `type-${Date.now()}`;
      let nextId = baseId;
      let counter = 1;
      while (sections.some((section) => section.id === nextId)) {
        counter += 1;
        nextId = `${baseId}-${counter}`;
      }

      const payload = {
        id: nextId,
        title,
        description: newSection.description.trim() || null,
        cta_label: null,
        action_link: null,
        checkout_fallback_message: null,
        purchase_label: null,
        purchase_link: null,
        manual_support_label: null,
        manual_support_link: null,
        payment_methods: [],
        sort_order: sections.length,
        is_active: true,
      };

      const { error } = await supabase.from(sectionsTable).insert(payload);
      if (error) {
        throw error;
      }

      const nextSections = [...sections, { ...payload, paymentMethodsText: "" }].sort(
        (a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0),
      );
      setSections(nextSections);
      setSelectedSectionId(payload.id);
      setNewSection({ title: "", description: "" });
      setShowNewSectionForm(false);
      setStatus({ type: "success", message: "Product type created successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to create product type." });
    } finally {
      setIsCreatingSection(false);
    }
  };

  const handleCreateOffering = async ({ publishVersion = false } = {}) => {
    const title = (newOffering.title || "").trim();
    const targetSectionId = newOffering.section_id || selectedSectionId || sections[0]?.id;
    if (!targetSectionId) {
      setStatus({ type: "error", message: "Select a product type before creating a product." });
      return false;
    }
    if (!title) {
      setStatus({ type: "error", message: "Add a product title first." });
      return false;
    }

    setIsCreatingOffering(true);
    setStatus({ type: "idle", message: "" });

    try {
      const baseId = slugify(title) || `offering-${Date.now()}`;
      let nextId = baseId;
      let counter = 1;
      while (offerings.some((offering) => offering.id === nextId)) {
        counter += 1;
        nextId = `${baseId}-${counter}`;
      }

      const scopedOfferings = offerings.filter((entry) => entry.section_id === targetSectionId);
      const hasExternalUrl = Boolean(String(newOffering.external_url || "").trim());
      const rawPrice = String(newOffering.price_usd || "").trim();
      const isFreeProduct = !hasExternalUrl && (!rawPrice || parseUsdAmount(rawPrice) === 0 || rawPrice.toLowerCase() === "free");
      const ctaType = newOffering.cta_type === "booking" ? "booking" : "checkout";
      const fulfillmentMode = newOffering.fulfillment_mode || "digital";
      const bookingEnabled = !hasExternalUrl && ctaType === "booking";
      const checkoutEnabled = !hasExternalUrl && !isFreeProduct && (ctaType === "checkout" || bookingEnabled);
      const priceUsd = parseUsdPrice(newOffering.price_usd);
      if (!hasExternalUrl && !isFreeProduct && priceUsd == null) {
        setStatus({ type: "error", message: "Add a USD price, enter 0 for a free product, or provide an external URL." });
        return false;
      }
      const freeProductError = getFreeProductError({
        isFreeProduct,
        fulfillmentMode,
        digitalDeliveryType: newOffering.digital_delivery_type || "download",
        deliveryUrl: newOffering.delivery_url,
        courses,
        offeringId: nextId,
        requireReady: Boolean(publishVersion),
      });
      if (freeProductError) {
        setStatus({ type: "error", message: freeProductError });
        return false;
      }
      const salePriceUsd = !hasExternalUrl && !isFreeProduct && priceUsd != null
        ? getSalePrice(priceUsd, newOffering.sale_discount_value, newOffering.sale_badge_type)
        : null;

      const payload = {
        id: nextId,
        section_id: targetSectionId,
        sort_order: scopedOfferings.length,
        is_active: Boolean(publishVersion),
        title,
        subtitle: newOffering.subtitle?.trim() || null,
        summary: newOffering.summary || null,
        long_description: newOffering.long_description || null,
        price_usd: isFreeProduct ? "0" : (priceUsd == null ? null : String(priceUsd)),
        sale_price_usd: salePriceUsd,
        sale_badge_type: salePriceUsd == null ? null : (newOffering.sale_badge_type === "amount" ? "amount" : "percent"),
        external_url: newOffering.external_url ? String(newOffering.external_url).trim() : null,
        cta_type: ctaType,
        fulfillment_mode: fulfillmentMode,
        digital_delivery_type: fulfillmentMode === "digital" ? newOffering.digital_delivery_type || "download" : null,
        delivery_url: fulfillmentMode === "digital" ? newOffering.delivery_url || null : null,
        reading_email_body: fulfillmentMode === "reading" ? newOffering.reading_email_body || null : null,
        access_expiry_days: newOffering.access_expiry_days ? Number(newOffering.access_expiry_days) : null,
        fulfillment_version: 1,
        cta_label: newOffering.cta_label || null,
        action_link: newOffering.action_link || null,
        checkout_fallback_message: newOffering.checkout_fallback_message || null,
        image_url: newOffering.image_url || null,
        image_alt: newOffering.image_alt || null,
        booking_enabled: bookingEnabled,
        booking_provider: bookingEnabled ? "calcom" : null,
        booking_status: "pending",
        booking_external_id: newOffering.booking_external_id || null,
        booking_url: bookingEnabled ? newOffering.booking_url || null : null,
        booking_cta_label: bookingEnabled ? newOffering.booking_cta_label || "Book now" : null,
        duration_minutes: bookingEnabled ? Number(newOffering.duration_minutes || 60) : null,
        session_format: bookingEnabled ? "google-meet" : null,
        host_id: bookingEnabled ? newOffering.host_id || defaultCalcomHostId || null : null,
        booking_last_error: null,
      };

      const { error } = await supabase.from(offeringsTable).insert(payload);
      if (error) {
        throw error;
      }
      await persistCheckoutConfig({
        id: payload.id,
        title: payload.title,
        priceUsd: salePriceUsd ?? priceUsd,
        enabled: checkoutEnabled,
      });

      let syncedFields = {
        booking_status: payload.booking_status,
        booking_external_id: payload.booking_external_id,
        booking_url: payload.booking_url,
        booking_provider: payload.booking_provider,
        booking_last_error: null,
      };

      if (bookingEnabled) {
        const bookingSyncResult = await syncBookingOffering({
          id: payload.id,
          title: payload.title,
          summary: payload.summary || "",
          is_active: Boolean(payload.is_active),
          cta_type: ctaType,
          booking_enabled: bookingEnabled,
          booking_provider: "calcom",
          booking_external_id: null,
          duration_minutes: Number(payload.duration_minutes || 60),
          session_format: "google-meet",
          host_id: payload.host_id || defaultCalcomHostId || null,
        });

        syncedFields = {
          booking_status: bookingSyncResult.booking_status || "failed",
          booking_external_id: bookingSyncResult.booking_external_id || null,
          booking_url: bookingSyncResult.booking_url || null,
          booking_provider: "calcom",
          booking_last_error: bookingSyncResult.booking_last_error || null,
        };

        await supabase
          .from(offeringsTable)
          .update({
            booking_status: syncedFields.booking_status,
            booking_external_id: syncedFields.booking_external_id,
            booking_url: syncedFields.booking_url,
            booking_provider: syncedFields.booking_provider,
            booking_last_error: syncedFields.booking_last_error,
            booking_last_synced_at: syncedFields.booking_status === "synced" ? new Date().toISOString() : null,
          })
          .eq("id", payload.id);
      }

      const createdOffering = { ...payload, ...syncedFields };
      setOfferings((prev) =>
        [...prev, createdOffering].sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0)),
      );
      setSelectedSectionId(targetSectionId);
      setShowNewOfferingForm(false);
      setSelectedOfferingId(payload.id);
      setStatus({
        type: syncedFields.booking_status === "failed" ? "error" : "success",
        message:
          syncedFields.booking_status === "failed"
            ? syncedFields.booking_last_error || "Product created, but booking sync failed."
            : publishVersion
              ? "Product created and published live."
              : "Product draft created successfully.",
      });
      return true;
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to create product." });
      return false;
    } finally {
      setIsCreatingOffering(false);
    }
  };

  const handleDeleteOffering = async (offeringId) => {
    if (!offeringId) return false;
    setIsDeletingOffering(true);
    setStatus({ type: "idle", message: "" });
    try {
      const { error: checkoutConfigError } = await supabase
        .from(checkoutConfigsTable)
        .delete()
        .eq("product_id", offeringId);
      if (checkoutConfigError) {
        throw checkoutConfigError;
      }
      const { error } = await supabase.from(offeringsTable).delete().eq("id", offeringId);
      if (error) {
        if (error.code === "23503") {
          throw new Error(
            "Cannot delete product because customer purchases or course access records are linked to it. Toggle it to Draft instead to hide it from visitors.",
          );
        }
        throw error;
      }

      setOfferings((prev) => prev.filter((entry) => entry.id !== offeringId));
      if (selectedOfferingId === offeringId) {
        setSelectedOfferingId("");
      }
      setStatus({ type: "success", message: "Product deleted successfully." });
      return true;
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to delete product." });
      return false;
    } finally {
      setIsDeletingOffering(false);
    }
  };

  const handleTogglePublishOffering = async (offeringId, currentActive) => {
    if (!offeringId) return;
    setStatus({ type: "idle", message: "" });
    try {
      const nextActive = !currentActive;
      const { error } = await supabase
        .from(offeringsTable)
        .update({ is_active: nextActive })
        .eq("id", offeringId);
      if (error) throw error;

      setOfferings((prev) =>
        prev.map((entry) => (entry.id === offeringId ? { ...entry, is_active: nextActive } : entry)),
      );
      setStatus({
        type: "success",
        message: nextActive ? "Product is now live on storefront." : "Product unpublished (set to draft).",
      });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to update product status." });
    }
  };

  const handleSaveGlobalContent = async () => {
    setIsSavingGlobal(true);
    setStatus({ type: "idle", message: "" });
    try {
      const sharedContentPayload = {
        id: 1,
        manual_instructions: fromLines(globalEditor.manualInstructionsText),
        legal_notes: fromLines(globalEditor.legalNotesText),
        closing_notes: fromLines(globalEditor.closingNotesText),
        newsletter_consent_label: globalEditor.newsletterConsentLabel.trim(),
      };

      const { error: sharedContentError } = await supabase.from(globalContentTable).upsert(sharedContentPayload);

      if (sharedContentError) {
        throw sharedContentError;
      }
      setStatus({ type: "success", message: "Shared content saved successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to save shared content." });
    } finally {
      setIsSavingGlobal(false);
    }
  };

  const handleSaveSiteSettings = async () => {
    setIsSavingSite(true);
    setStatus({ type: "idle", message: "" });
    try {
      const brandPayload = {
        id: 1,
        nav_title: siteSettingsEditor.brand.navTitle,
        full_title: siteSettingsEditor.brand.fullTitle,
        footer_tagline: siteSettingsEditor.brand.footerTagline,
        shop_label: siteSettingsEditor.brand.shopLabel,
        shop_href: siteSettingsEditor.brand.shopHref,
        support_email: siteSettingsEditor.brand.supportEmail,
        profile_image_url: siteSettingsEditor.profile.imageUrl,
        profile_image_alt: siteSettingsEditor.profile.imageAlt,
        profile_role_label: siteSettingsEditor.profile.roleLabel,
      };
      const themePayload = {
        id: 1,
        primary_color: siteSettingsEditor.theme.primary,
        primary_light_color: siteSettingsEditor.theme.primaryLight,
        secondary_color: siteSettingsEditor.theme.secondary,
        accent_color: siteSettingsEditor.theme.accent,
        dark_color: siteSettingsEditor.theme.dark,
      };
      const footerPayload = {
        id: 1,
        intro_eyebrow: siteSettingsEditor.footer.introEyebrow,
        intro_heading: siteSettingsEditor.footer.introHeading,
        status_label: siteSettingsEditor.footer.statusLabel,
        terms_label: siteSettingsEditor.footer.termsLabel,
        terms_href: siteSettingsEditor.footer.termsHref,
        privacy_label: siteSettingsEditor.footer.privacyLabel,
        privacy_href: siteSettingsEditor.footer.privacyHref,
        newsletter_form_action:
          siteSettingsEditor.sections.find((section) => section.id === "newsletter")?.formAction || null,
      };
      const faqPayload = {
        id: 1,
        faqs: Array.isArray(siteSettingsEditor.faqs) ? siteSettingsEditor.faqs : [],
      };

      const [{ error: brandError }, { error: themeError }, { error: footerError }, { error: faqError }] = await Promise.all([
        supabase.from(brandSettingsTable).upsert(brandPayload),
        supabase.from(themeSettingsTable).upsert(themePayload),
        supabase.from(footerSettingsTable).upsert(footerPayload),
        supabase.from(faqSettingsTable).upsert(faqPayload),
        supabase
          .from(globalContentTable)
          .update({
            theme_primary: themePayload.primary_color,
            theme_primary_light: themePayload.primary_light_color,
            theme_secondary: themePayload.secondary_color,
            theme_accent: themePayload.accent_color,
            theme_dark: themePayload.dark_color,
            brand_nav_title: brandPayload.nav_title,
            brand_full_title: brandPayload.full_title,
            brand_footer_tagline: brandPayload.footer_tagline,
            brand_shop_label: brandPayload.shop_label,
            brand_shop_href: brandPayload.shop_href,
            brand_support_email: brandPayload.support_email,
            profile_image_url: brandPayload.profile_image_url,
            profile_image_alt: brandPayload.profile_image_alt,
            profile_role_label: brandPayload.profile_role_label,
          })
          .eq("id", 1),
      ]);

      assertNoError(brandError);
      assertNoError(themeError);
      assertNoError(footerError);
      assertNoError(faqError);

      const sectionRows = siteSettingsEditor.sections.map((section, index) => ({
        key: section.id,
        label: section.label,
        anchor: section.anchor,
        is_enabled: Boolean(section.enabled),
        show_in_nav: Boolean(section.navVisible),
        show_in_footer: Boolean(section.footerVisible),
        sort_order: index,
        eyebrow: section.eyebrow || null,
        heading: section.heading || null,
        description: section.description || null,
        primary_cta_label: section.primaryCtaLabel || null,
        primary_cta_href: section.primaryCtaHref || null,
        secondary_cta_label: section.secondaryCtaLabel || null,
        secondary_cta_href: section.secondaryCtaHref || null,
        supporting_eyebrow: section.supportingEyebrow || null,
        supporting_heading: section.supportingHeading || null,
        supporting_description: section.supportingDescription || null,
        form_heading: section.formHeading || null,
        form_description: section.formDescription || null,
        form_submit_label: section.formSubmitLabel || null,
        form_disclaimer: section.formDisclaimer || null,
        form_action: section.formAction || null,
        featured_offering_id: section.featuredOfferingId || null,
      }));
      const { error: sectionsError } = await supabase.from(siteSectionsTable).upsert(sectionRows, {
        onConflict: "key",
      });
      assertNoError(sectionsError);

      const { error: deleteItemsError } = await supabase.from(siteSectionItemsTable).delete().not("key", "is", null);
      assertNoError(deleteItemsError);
      if (siteSettingsEditor.sectionItems.length) {
        const itemRows = siteSettingsEditor.sectionItems.map((item, index) => ({
          key: item.key,
          section_key: item.sectionKey,
          item_type: item.itemType || "card",
          title: item.title || null,
          description: item.description || null,
          label: item.label || null,
          href: item.href || null,
          icon: item.icon || null,
          image_url: item.imageUrl || null,
          image_alt: item.imageAlt || null,
          sort_order: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : index,
          is_enabled: Boolean(item.enabled),
        }));
        const { error: itemsError } = await supabase.from(siteSectionItemsTable).insert(itemRows);
        assertNoError(itemsError);
      }

      const { error: deleteLinksError } = await supabase.from(siteLinksTable).delete().not("key", "is", null);
      assertNoError(deleteLinksError);
      if (siteSettingsEditor.links.length) {
        const linkRows = siteSettingsEditor.links.map((link, index) => ({
          key: link.key,
          group_key: link.groupKey,
          label: link.label || "Untitled",
          value: link.value || null,
          href: link.href || null,
          icon: link.icon || null,
          sort_order: Number.isFinite(Number(link.sortOrder)) ? Number(link.sortOrder) : index,
          is_enabled: Boolean(link.enabled),
        }));
        const { error: linksError } = await supabase.from(siteLinksTable).insert(linkRows);
        assertNoError(linksError);
      }

      await refreshSettings({ throwOnError: true });
      setStatus({ type: "success", message: "Website settings saved successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to save website settings." });
    } finally {
      setIsSavingSite(false);
    }
  };

  const handleSaveFaqs = async () => {
    setIsSavingFaqs(true);
    setStatus({ type: "idle", message: "" });
    try {
      const { error } = await supabase.from(faqSettingsTable).upsert({
        id: 1,
        faqs: Array.isArray(siteSettingsEditor.faqs) ? siteSettingsEditor.faqs : [],
      });
      assertNoError(error);
      await refreshSettings({ throwOnError: true });
      setStatus({ type: "success", message: "FAQs saved successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to save FAQs." });
    } finally {
      setIsSavingFaqs(false);
    }
  };

  const handleSaveCommentsEnabled = async (enabled) => {
    setIsSavingCommentsEnabled(true);
    setStatus({ type: "idle", message: "" });
    try {
      const { error } = await supabase
        .from(globalContentTable)
        .update({ comments_enabled: Boolean(enabled) })
        .eq("id", 1)
        .select("id")
        .single();
      assertNoError(error);
      await refreshSettings({ throwOnError: true });
      setStatus({ type: "success", message: `Public comments ${enabled ? "enabled" : "disabled"}.` });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to update comment settings." });
    } finally {
      setIsSavingCommentsEnabled(false);
    }
  };

  const persistReviews = async (normalizedRows) => {
    setIsSavingReviews(true);
    setStatus({ type: "idle", message: "" });
    try {
      const invalid = normalizedRows.find((row) => !row.quote || !row.author);
      if (invalid) {
        throw new Error("Every review needs both quote and author.");
      }

      const { error: deleteError } = await supabase.from(reviewsTable).delete().gte("id", 0);
      if (deleteError) {
        throw deleteError;
      }

      if (normalizedRows.length) {
        const rowsForInsert = normalizedRows.map(({ id, ...row }) => row);
        const { data: insertedRows, error: insertError } = await supabase
          .from(reviewsTable)
          .insert(rowsForInsert)
          .select("id,placement,offering_id,heading,quote,author,image_url,image_alt,rating,sort_order,is_active");
        if (insertError) {
          throw insertError;
        }
        setSavedReviewsSnapshot(
          (insertedRows || []).map((row) => ({
            ...row,
            section_id: row.offering_id ? getSectionIdForOffering(row.offering_id) : "",
            offering_id: row.offering_id || "",
          })),
        );
      } else {
        setSavedReviewsSnapshot([]);
      }
      setReviewSaveSummary(null);
      setStatus({ type: "success", message: "Reviews saved successfully." });
    } catch (error) {
      setStatus({ type: "error", message: error?.message || "Unable to save reviews." });
    } finally {
      setIsSavingReviews(false);
    }
  };

  const handleSaveReviews = () => {
    const formatReviewLabel = (row) => {
      const primary = row.heading || row.author || "Untitled review";
      const placement = row.placement || "home";
      const offeringTitle = row.offering_id
        ? offerings.find((offering) => offering.id === row.offering_id)?.title || row.offering_id
        : null;

      if (placement === "buy" && offeringTitle) {
        return `${primary} (${placement}: ${offeringTitle})`;
      }

      return `${primary} (${placement})`;
    };

    const normalizeForDiff = (entries) =>
      entries.map((entry, index) => ({
        id: entry.id,
        placement: entry.placement || "home",
        offering_id: entry.offering_id || null,
        heading: entry.heading || null,
        quote: (entry.quote || "").trim(),
        author: (entry.author || "").trim(),
        image_url: (entry.image_url || "").trim() || null,
        image_alt: (entry.image_alt || "").trim() || null,
        rating: Number(entry.rating) || null,
        sort_order: index,
        is_active: Boolean(entry.is_active),
      }));

    const normalizedRows = normalizeForDiff(reviewsEditor);
    const savedRows = normalizeForDiff(savedReviewsSnapshot);
    const savedMap = new Map(savedRows.map((row) => [row.id, row]));
    const nextMap = new Map(normalizedRows.map((row) => [row.id, row]));
    const addedRows = normalizedRows.filter((row) => String(row.id).startsWith("new-"));
    const deletedRows = savedRows.filter((row) => !nextMap.has(row.id));
    const modifiedRows = normalizedRows.filter((row) => {
      if (String(row.id).startsWith("new-")) {
        return false;
      }
      const previous = savedMap.get(row.id);
      return previous ? JSON.stringify(previous) !== JSON.stringify(row) : false;
    });

    const addedCount = addedRows.length;
    const deletedCount = deletedRows.length;
    const modifiedCount = modifiedRows.length;

    const changeSummary = [];
    if (addedCount) changeSummary.push(`${addedCount} added`);
    if (modifiedCount) changeSummary.push(`${modifiedCount} modified`);
    if (deletedCount) changeSummary.push(`${deletedCount} deleted`);

    if (!changeSummary.length) {
      setStatus({ type: "error", message: "No review changes to save." });
      return;
    }

    setReviewSaveSummary({
      normalizedRows,
      addedCount,
      modifiedCount,
      deletedCount,
      addedDetails: addedRows.map(formatReviewLabel),
      modifiedDetails: modifiedRows.map(formatReviewLabel),
      deletedDetails: deletedRows.map(formatReviewLabel),
    });
  };

  return {
    handleCreateOffering,
    handleCreateSection,
    handleDeleteOffering,
    handleSaveGlobalContent,
    handleSaveOffering,
    handleSaveReviews,
    handleSaveSection,
    handleSaveFaqs,
    handleSaveCommentsEnabled,
    handleSaveSiteSettings,
    handleTogglePublishOffering,
    isCreatingOffering,
    isCreatingSection,
    isDeletingOffering,
    isSavingGlobal,
    isSavingFaqs,
    isSavingCommentsEnabled,
    isSavingOffering,
    isSavingReviews,
    isSavingSection,
    isSavingSite,
    persistReviews,
  };
}
