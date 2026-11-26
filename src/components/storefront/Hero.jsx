import { useSiteSettings } from "../../context/SiteSettingsContext";
import RichTextContent from "../ui/RichTextContent";

const Hero = () => {
  const { settings, getSection } = useSiteSettings();
  const heroSection = getSection("hero");

  return (
    <section
      id="hero"
      className="storefront-screen-section relative min-h-screen min-h-[100svh] items-center overflow-hidden"
      style={{ background: "linear-gradient(145deg, var(--site-background), var(--site-surface) 58%, var(--site-background))" }}
    >
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 px-6 lg:grid-cols-[1fr_0.82fr] lg:gap-20">
        <div className="space-y-6">
          <h1 className="max-w-3xl text-[clamp(2.4rem,5.5vw,4.8rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[var(--site-text)]">
            {heroSection?.heading}
          </h1>
          <RichTextContent
            value={heroSection?.description}
            className="max-w-2xl text-base leading-relaxed text-[var(--site-text-muted)] sm:text-lg"
          />

          <div className="flex flex-wrap gap-3">
            <a
              href={heroSection?.primaryCtaHref || "#programs"}
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--site-brand-primary)] px-7 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
            >
              {heroSection?.primaryCtaLabel || "Explore offerings"}
            </a>
            <a
              href={heroSection?.secondaryCtaHref || "#contact"}
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[var(--site-border)] bg-[var(--site-surface)]/50 px-7 text-sm font-semibold text-[var(--site-text)] transition-colors hover:border-[var(--site-border)] hover:bg-[var(--site-surface)]/80"
            >
              {heroSection?.secondaryCtaLabel || "Book a discovery call"}
            </a>
          </div>

        </div>

        <figure className="relative">
          {settings.profile?.imageUrl ? (
            <img
              src={settings.profile.imageUrl}
              alt={settings.profile.imageAlt || "Founder"}
              className="h-[320px] w-full rounded-2xl border border-[var(--site-border)] object-cover object-center sm:h-[400px] lg:h-[480px]"
            />
          ) : (
            <div aria-hidden="true" className="flex h-[320px] items-end rounded-2xl bg-[linear-gradient(145deg,var(--site-surface),var(--site-background))] p-8 text-4xl font-semibold tracking-tight text-[var(--site-brand-primary-light-text)] sm:h-[400px] lg:h-[480px]">
              {settings.brand?.navTitle || "NEHAL"}
            </div>
          )}
          <figcaption className="hero-role-label absolute bottom-4 left-1/2 w-[88%] max-w-[34rem] -translate-x-1/2 whitespace-normal break-words rounded-full border border-[var(--site-brand-primary)]/35 bg-[var(--site-surface)] px-6 py-3 text-center text-[var(--site-text)] shadow-lg backdrop-blur-sm sm:bottom-5 sm:px-8">
            {settings.profile?.roleLabel || "Founder"}
          </figcaption>
        </figure>

      </div>
    </section>
  );
};

export default Hero;
