import { useRef } from "react";
import { Layers3, Library, Sparkles, Users } from "lucide-react";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { useGsapHover, useGsapReveal } from "../hooks/useGsapMotion";
import RichTextContent from "./ui/RichTextContent";

const serviceIcons = {
  sparkles: Sparkles,
  layers: Layers3,
  library: Library,
  users: Users,
};

const Services = () => {
  const servicesRef = useRef(null);
  const { getSection, getSectionItems } = useSiteSettings();
  const servicesSection = getSection("services");
  const services = getSectionItems("services");

  useGsapReveal(servicesRef, [services.length]);
  useGsapHover(servicesRef, "[data-gsap-hover]", [services.length]);

  return (
    <section
      ref={servicesRef}
      id="services"
      className="relative min-h-screen overflow-hidden py-20 lg:py-24"
      style={{
        background: "linear-gradient(145deg, var(--site-background), var(--site-surface))",
      }}
    >
      {/* Dynamic Background Accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -left-[10%] top-0 h-[500px] w-[500px] rounded-full blur-[120px] opacity-20"
          style={{ backgroundColor: 'var(--site-brand-secondary)' }}
        />
        <div
          className="absolute -right-[5%] bottom-0 h-[400px] w-[400px] rounded-full blur-[100px] opacity-10"
          style={{ backgroundColor: 'var(--site-brand-primary)' }}
        />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] mix-blend-overlay" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6">
        <div className="max-w-3xl" data-gsap-reveal>


          <h2 className="text-4xl font-bold tracking-tight text-[var(--site-text)] sm:text-5xl lg:text-6xl mb-8 leading-[1.1]">
            {servicesSection?.heading}
          </h2>

          <div className="h-1 w-20 bg-[var(--site-brand-primary)]/50 mb-8 rounded-full" />

          <RichTextContent
            value={servicesSection?.description}
            className="text-lg leading-relaxed text-[var(--site-text-muted)] max-w-2xl font-medium"
          />
        </div>

        <div className="mt-24 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => {
            const Icon = serviceIcons[service.icon] || Sparkles;
            return (
              <div
                key={service.key}
                data-gsap-reveal
                data-gsap-hover
                className="group relative flex flex-col overflow-hidden rounded-[2.5rem] border border-[var(--site-border)] bg-[var(--site-surface)]/[0.02] p-8 md:p-10 transition-all duration-500 hover:border-[var(--site-brand-primary)]/30 hover:bg-[var(--site-surface)]/[0.04] shadow-2xl backdrop-blur-2xl"
              >
                {/* Hover Glow Effect */}
                <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-[var(--site-brand-primary)]/10 blur-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                <div className="relative z-10">
                  <div className="mb-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--site-surface)]/[0.03] text-[var(--site-brand-primary-text)] border border-[var(--site-border)] transition-all duration-500 group-hover:scale-110 group-hover:bg-[var(--site-brand-primary)] group-hover:text-[var(--site-on-primary)] shadow-lg">
                    <Icon className="h-8 w-8" />
                  </div>

                  <h3 className="text-xl font-bold text-[var(--site-text)] mb-4 group-hover:text-[var(--site-brand-primary-text)] transition-colors">
                    {service.title}
                  </h3>

                  <div className="text-sm leading-relaxed text-[var(--site-text-muted)] font-medium group-hover:text-[var(--site-text)] transition-colors">
                    <RichTextContent value={service.description} />
                  </div>
                </div>

                {/* Corner Decoration */}
                {/* <div className="absolute bottom-6 right-6 h-10 w-10 opacity-0 transition-all duration-500 group-hover:opacity-100 translate-x-3 translate-y-3 group-hover:translate-x-0 group-hover:translate-y-0">
                  <svg className="h-full w-full text-[var(--site-brand-primary-text)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M7 17L17 7M17 7H7M17 7V17" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div> */}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Services;
