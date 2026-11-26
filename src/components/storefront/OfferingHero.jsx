import { useState } from "react";
import { useSiteSettings } from "../../context/SiteSettingsContext";
import RichTextContent from "../ui/RichTextContent";

const OfferingHero = ({ section }) => {
  const { settings } = useSiteSettings();
  const imageUrl = section.heroImageUrl || settings?.global?.profile_image_url;
  const [imageFailed, setImageFailed] = useState(false);

  const handleCtaClick = () => {
    const href = section.heroCtaHref || `#${section.id}`;
    if (href.startsWith("#")) {
      const target = document.querySelector(href) || document.querySelector(`#${section.id}`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      } else if (window.location.pathname.startsWith("/offerings") || window.location.pathname === "/") {
        window.location.href = `/#${section.id}`;
      }
      return;
    }
    if (href.startsWith("http") || href.startsWith("/")) window.location.href = href;
  };

  return (
    <section className="storefront-screen-section relative min-h-screen min-h-[100svh] items-center overflow-hidden">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 px-6 pb-16 lg:grid-cols-[1fr_0.82fr] lg:gap-20 lg:pb-28">
        <div className="order-1 space-y-7">
          <h1 className="max-w-3xl text-[clamp(2.4rem,5.5vw,4.8rem)] font-semibold leading-[1.04] tracking-[-0.045em] text-[var(--site-text)]">
            {section.heroTitle}
          </h1>
          <RichTextContent
            value={section.heroDescription}
            className="max-w-2xl text-base leading-relaxed text-[var(--site-text-muted)] sm:text-lg"
          />
          <button
            type="button"
            onClick={handleCtaClick}
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--site-brand-primary)] px-7 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
          >
            {section.heroCtaLabel || "Browse offerings"}
          </button>
        </div>

        <div className="order-2">
          {imageUrl && !imageFailed ? (
            <img
              src={imageUrl}
              alt={section.heroImageAlt || section.heroTitle || ""}
              className="h-[280px] w-full rounded-2xl border border-[var(--site-border)] object-cover sm:h-[360px] lg:h-[460px]"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div aria-hidden="true" className="flex h-[280px] items-end rounded-2xl bg-[linear-gradient(145deg,var(--site-surface),var(--site-background))] p-8 text-4xl font-semibold tracking-tight text-[var(--site-brand-primary-light-text)] sm:h-[360px] lg:h-[460px]">
              {settings?.brand?.navTitle || "NEHAL"}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default OfferingHero;
