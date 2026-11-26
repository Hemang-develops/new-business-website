import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { supabase } from "../supabase-client";
import { defaultSiteSettings, normalizeSiteSettingsFromRows, siteThemeCssVariables } from "../services/siteSettings";
import { globalContentTable } from "../pages/admin/catalogAdminHelpers";

import {
  siteSettingsView,
  siteSectionsTable,
  siteSectionItemsTable,
  siteLinksTable,
} from "../pages/admin/catalogAdminHelpers";

const SiteSettingsContext = createContext({
  settings: null,
  isLoading: true,
  error: null,
  refreshSettings: async () => {},
  refreshLegalSettings: async () => {},
  getSection: () => null,
  getSectionItems: () => [],
  getLinks: () => [],
});

export const applyThemeVariables = (theme) => {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  Object.entries(siteThemeCssVariables(theme)).forEach(([key, value]) => root.style.setProperty(key, value));
};

export const SiteSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshSettings = useCallback(async ({ throwOnError = false } = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const [globalRes, legalDocsRes, legalContentRes, sectionsRes, itemsRes, linksRes] = await Promise.all([
        supabase
          .from(siteSettingsView)
          .select("*")
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from(globalContentTable)
          .select("legal_privacy_policy_doc_url,legal_terms_of_service_doc_url,legal_cookie_policy_doc_url,comments_enabled")
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from(globalContentTable)
          .select("legal_privacy_policy_content,legal_terms_of_service_content,legal_cookie_policy_content,current_offer_popup_enabled,current_offer_popup_title,current_offer_popup_message,current_offer_popup_cta_label,current_offer_popup_cta_href,current_offer_popup_image_url")
          .eq("id", 1)
          .maybeSingle(),
        supabase
          .from(siteSectionsTable)
          .select("key,label,anchor,is_enabled,show_in_nav,show_in_footer,sort_order,eyebrow,heading,description,primary_cta_label,primary_cta_href,secondary_cta_label,secondary_cta_href,supporting_eyebrow,supporting_heading,supporting_description,form_heading,form_description,form_submit_label,form_disclaimer,form_action,featured_offering_id")
          .order("sort_order", { ascending: true }),
        supabase
          .from(siteSectionItemsTable)
          .select("key,section_key,item_type,title,description,label,href,icon,image_url,image_alt,sort_order,is_enabled")
          .order("sort_order", { ascending: true }),
        supabase
          .from(siteLinksTable)
          .select("key,group_key,label,value,href,icon,sort_order,is_enabled")
          .order("group_key", { ascending: true })
          .order("sort_order", { ascending: true }),
      ]);

      if (globalRes.error) {
        throw globalRes.error;
      }
      if (sectionsRes.error) {
        throw sectionsRes.error;
      }
      if (itemsRes.error) {
        throw itemsRes.error;
      }
      if (linksRes.error) {
        throw linksRes.error;
      }

      const rawData = {
        global: {
          ...(globalRes.data || {}),
          ...(legalDocsRes.error ? {} : legalDocsRes.data || {}),
          ...(legalContentRes.error ? {} : legalContentRes.data || {}),
        },
        sections: sectionsRes.data || [],
        sectionItems: itemsRes.data || [],
        links: linksRes.data || [],
      };
      setSettings(normalizeSiteSettingsFromRows(rawData));
      return rawData;
    } catch (loadError) {
      console.warn("Site settings load failed:", loadError);
      setSettings(defaultSiteSettings);
      setError(loadError);
      if (throwOnError) {
        throw loadError;
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshLegalSettings = useCallback(async () => {
    const [documentsRes, contentRes] = await Promise.all([
      supabase
        .from(globalContentTable)
        .select("legal_privacy_policy_doc_url,legal_terms_of_service_doc_url,legal_cookie_policy_doc_url")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from(globalContentTable)
        .select("legal_privacy_policy_content,legal_terms_of_service_content,legal_cookie_policy_content")
        .eq("id", 1)
        .maybeSingle(),
    ]);
    if (documentsRes.error) throw documentsRes.error;

    const documents = documentsRes.data || {};
    const content = contentRes.error ? {} : contentRes.data || {};
    setSettings((current) => current ? {
      ...current,
      legal: {
        ...current.legal,
        privacyPolicyDocUrl: documents.legal_privacy_policy_doc_url || null,
        termsOfServiceDocUrl: documents.legal_terms_of_service_doc_url || null,
        cookiePolicyDocUrl: documents.legal_cookie_policy_doc_url || null,
        privacyPolicyContent: content.legal_privacy_policy_content || "",
        termsOfServiceContent: content.legal_terms_of_service_content || "",
        cookiePolicyContent: content.legal_cookie_policy_content || "",
      },
    } : current);
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    if (settings?.theme) {
      applyThemeVariables(settings.theme);
      return;
    }
    applyThemeVariables(defaultSiteSettings.theme);
  }, [settings?.theme]);

  const value = useMemo(
    () => ({
      settings,
      isLoading,
      error,
      refreshSettings,
      refreshLegalSettings,
      getSection: (sectionId) => settings?.sections?.find((section) => section.id === sectionId) || null,
      getSectionItems: (sectionId) =>
        settings?.sectionItems?.filter((item) => item.sectionKey === sectionId && item.enabled) || [],
      getLinks: (groupKey) =>
        settings?.links?.filter((link) => link.groupKey === groupKey && link.enabled) || [],
    }),
    [error, isLoading, settings, refreshLegalSettings, refreshSettings],
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
};

export const useSiteSettings = () => useContext(SiteSettingsContext);
