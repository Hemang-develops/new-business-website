import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const escapeEmailHtml = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const emailText = (value: unknown) => escapeEmailHtml(value);

type EmailPalette = Record<string, string>;

const fallbackPalette: EmailPalette = {
  background: "#f2e8d8", surface: "#faf5ec", text: "#342a25", muted: "#6e6055",
  border: "#8f8274", primary: "#c9975c", primaryLight: "#754630", secondary: "#756276",
  onPrimary: "#342a25", accent: "#754630",
};

const hex = (value: unknown, fallback: string) => {
  const candidate = String(value || "").trim();
  return /^#[\da-f]{6}$/i.test(candidate) ? candidate.toLowerCase() : fallback;
};

const rgb = (color: string) => [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16));
const luminance = (color: string) => rgb(color).map((channel) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}).reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
const mix = (foreground: string, background: string, amount: number) => {
  const fg = rgb(foreground);
  const bg = rgb(background);
  return `#${fg.map((value, index) => Math.round(value * amount + bg[index] * (1 - amount)).toString(16).padStart(2, "0")).join("")}`;
};
const contrastRatio = (foreground: string, background: string) => {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};
const contrastText = (background: string) => {
  const brandNeutrals = ["#342a25", "#fffaf3"];
  const bestBrandNeutral = brandNeutrals.reduce((best, candidate) =>
    contrastRatio(candidate, background) > contrastRatio(best, background) ? candidate : best);
  if (contrastRatio(bestBrandNeutral, background) >= 4.5) return bestBrandNeutral;
  return ["#000000", "#ffffff"].reduce((best, candidate) =>
    contrastRatio(candidate, background) > contrastRatio(best, background) ? candidate : best);
};
const accessibleText = (color: string, backgrounds: string[], fallback: string) =>
  backgrounds.every((background) => contrastRatio(color, background) >= 4.5) ? color : fallback;

export const createEmailPalette = (settings: Record<string, unknown> | null | undefined) => {
  const background = hex(settings?.theme_dark, fallbackPalette.background);
  const text = contrastText(background);
  const isLight = luminance(background) > 0.38;
  const surface = mix("#ffffff", background, isLight ? 0.32 : 0.12);
  const primary = hex(settings?.theme_primary, fallbackPalette.primary);
  const accent = hex(settings?.theme_accent, fallbackPalette.accent);
  return {
    background,
    surface,
    text,
    muted: mix(text, background, 0.76),
    border: mix(text, background, 0.55),
    primary,
    primaryLight: hex(settings?.theme_primary_light, fallbackPalette.primaryLight),
    secondary: hex(settings?.theme_secondary, fallbackPalette.secondary),
    onPrimary: contrastText(primary),
    accent: accessibleText(accent, [background, surface], text),
  };
};

export const loadEmailPalette = async (supabase: SupabaseClient) => {
  try {
    const { data, error } = await supabase.from("storefront_site_settings_composed_v")
      .select("theme_primary,theme_primary_light,theme_secondary,theme_accent,theme_dark").eq("id", 1).maybeSingle();
    if (error) throw error;
    return createEmailPalette(data);
  } catch (error) {
    console.warn("[email-theme] Could not load the selected site palette; using the warm default.", error);
    return fallbackPalette;
  }
};

export const emailButton = (href: string, label: string, palette: EmailPalette = fallbackPalette) => {
  let safeHref: string;
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    safeHref = escapeEmailHtml(url.toString());
  } catch {
    return "";
  }

  return `<p style="margin:28px 0;"><a href="${safeHref}" style="display:inline-block;border-radius:999px;background:${palette.primary};color:${palette.onPrimary};padding:14px 22px;font-weight:800;text-decoration:none;letter-spacing:.08em;text-transform:uppercase;font-size:12px;">${escapeEmailHtml(label)}</a></p>`;
};

export const renderBrandedEmail = ({
  title,
  previewText,
  label,
  contentHtml,
  footerText = "With gratitude,",
  palette = fallbackPalette,
}: {
  title: string;
  previewText: string;
  label: string;
  contentHtml: string;
  footerText?: string;
  palette?: EmailPalette;
}) => {
  const brandName = escapeEmailHtml(Deno.env.get("BRAND_NAME") || "Nehal Patel");

  return `<!DOCTYPE html>
<html lang="en" style="margin:0;padding:0;">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeEmailHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${palette.background};font-family:Arial,Helvetica,sans-serif;color:${palette.text};">
    <div style="display:none;max-height:0;overflow:hidden;color:transparent;opacity:0;">${escapeEmailHtml(previewText)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${palette.background};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;">
            <tr>
              <td align="center" style="padding:0 12px 18px;">
                <span style="display:inline-block;padding:10px 18px;border:1px solid ${palette.border};border-radius:999px;background-color:${palette.surface};color:${palette.primary};font-size:11px;font-weight:700;letter-spacing:0.28em;text-transform:uppercase;">${brandName}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:40px 32px;border:1px solid ${palette.border};border-radius:28px;background-color:${palette.surface};">
                <div style="margin:0 0 18px;">
                  <span style="display:inline-block;padding:7px 12px;border:1px solid ${palette.border};border-radius:999px;background-color:${palette.background};color:${palette.accent};font-size:11px;font-weight:700;letter-spacing:0.22em;line-height:1.4;text-transform:uppercase;">${escapeEmailHtml(label)}</span>
                </div>
                <h1 style="margin:0 0 16px;color:${palette.text};font-size:34px;font-weight:700;line-height:1.15;">${escapeEmailHtml(title)}</h1>
                <div style="color:${palette.text};font-size:16px;line-height:1.75;">${contentHtml}</div>
              </td>
            </tr>
            <tr><td align="center" style="padding:18px 16px 0;color:${palette.muted};font-size:12px;line-height:1.7;">${escapeEmailHtml(footerText)}<br />${brandName}</td></tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};
