import { useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import About from '../../components/About';
import Contact from '../../components/Contact';
import Navigation from '../../components/Navigation';
import Newsletter from '../../components/Newsletter';
import PersonalizedCoachingCTA from '../../components/PersonalizedCoachingCTA';
import Programs from '../../components/Programs';
import Resources from '../../components/Resources';
import Services from '../../components/Services';
import Testimonials from '../../components/Testimonials';
import Footer from '../../components/common/Footer';
import Hero from '../../components/storefront/Hero';
import SiteLoadingScreen from '../../components/storefront/SiteLoadingScreen';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const HomeExperience = ({ enabledSections, sectionComponents }) => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.querySelector(location.hash);
      if (target) {
        setTimeout(() => {
          const y = target.getBoundingClientRect().top + window.pageYOffset;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }, 200);
      }
    }
  }, [location]);

  return (
    <div className="storefront-theme relative min-h-screen overflow-hidden">
      <Navigation />
      <main className="relative z-10">
        {enabledSections.map((section) => (
          <div
            key={section.id}
            className="home-page-section relative overflow-hidden"
          >
            {sectionComponents[section.id]}
          </div>
        ))}
      </main>
      <Footer />
    </div>
  );
};

export function Home() {
  const { settings, isLoading, error } = useSiteSettings();
  const sectionComponents = useMemo(
    () => ({
      hero: <Hero />,
      about: <About />,
      programs: <Programs />,
      services: <Services />,
      testimonials: <Testimonials />,
      resources: <Resources />,
      coaching: <PersonalizedCoachingCTA />,
      contact: <Contact />,
      newsletter: <Newsletter />,
    }),
    [],
  );
  const enabledSections = useMemo(
    () => (settings?.sections || []).filter((section) => section.enabled && sectionComponents[section.id]),
    [sectionComponents, settings?.sections],
  );

  if (error) {
    return (
      <div className="storefront-theme relative min-h-screen overflow-hidden">
        <main className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16">
          <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--site-brand-accent)]/20 bg-[var(--site-background)]/50 p-8 text-center">
            <h1 className="text-3xl font-semibold text-[var(--site-text)]">Unable to load site content</h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--site-text-muted)]">
              The latest website data could not be loaded, so the page has been paused instead of showing outdated content.
            </p>
            <p className="mt-6 text-sm text-[var(--site-brand-accent-text)]">{error.message || "Please try refreshing the page."}</p>
          </div>
        </main>
      </div>
    );
  }

  if (isLoading || !settings) {
    return <SiteLoadingScreen title="Entering the sanctuary" description="Take a breath while the experience settles into place." />;
  }

  return <HomeExperience enabledSections={enabledSections} sectionComponents={sectionComponents} />;
}
