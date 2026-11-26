import { useSiteSettings } from "../context/SiteSettingsContext";
import { defaultSiteSettings } from "../services/siteSettings";
import RichTextContent from "./ui/RichTextContent";

const CTA = () => {
  const { getSection, settings } = useSiteSettings();
  const siteSettings = settings || defaultSiteSettings;
  const ctaSection = getSection("cta");

  const supportEmail = siteSettings.brand.supportEmail || "highfrequencies11@gmail.com";

  return (
    <section 
      className="relative min-h-[70vh] flex items-center justify-center overflow-hidden py-24"
      style={{
        background: "linear-gradient(145deg, var(--site-background), var(--site-surface))",
      }}
    >
      {/* Dynamic Background Orchestration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div 
          className="absolute -top-[10%] left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full blur-[150px] opacity-15"
          style={{ backgroundColor: 'var(--site-brand-primary)' }}
        />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] mix-blend-overlay" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center justify-center gap-10 px-6 text-center">


        <h2 className="text-4xl font-bold tracking-tight text-[var(--site-text)] sm:text-5xl leading-[1.1]">
          {ctaSection?.heading || "Your next quantum leap is one decision away."}
        </h2>
        
        <RichTextContent
          value={ctaSection?.description || "<p>When you say yes to yourself, the universe reschedules everything in your favor. Let's co-create the timeline where your desires are the new normal.</p>"}
          className="max-w-2xl text-lg leading-relaxed text-[var(--site-text-muted)] font-medium"
        />

        <div className="flex flex-wrap justify-center gap-6">
          <a
            href={`mailto:${supportEmail}?subject=I%27m%20ready%20to%20work%20with%20Nehal`}
            className="inline-flex h-14 items-center justify-center rounded-2xl bg-[var(--site-brand-primary)] px-10 text-sm font-bold uppercase tracking-widest text-[var(--site-on-primary)] transition-all hover:bg-[var(--site-brand-primary)] hover:-translate-y-1 active:scale-95 shadow-lg"
          >
            {ctaSection?.primaryCtaLabel || "Start a conversation"}
          </a>
          <a
            href={ctaSection?.secondaryCtaHref || "#programs"}
            className="inline-flex h-14 items-center justify-center rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.03] px-10 text-sm font-bold uppercase tracking-widest text-[var(--site-text)] transition-all hover:bg-[var(--site-surface)]/[0.08] hover:border-[var(--site-border)] hover:-translate-y-1 active:scale-95 backdrop-blur-xl"
          >
            {ctaSection?.secondaryCtaLabel || "View offerings"}
          </a>
        </div>
      </div>
    </section>
  );
};

export default CTA;
