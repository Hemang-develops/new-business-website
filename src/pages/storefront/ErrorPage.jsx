import Navigation from '../../components/Navigation';
import Footer from '../../components/common/Footer';
import { useRef } from 'react';
import { useGsapHover, useGsapPulse, useGsapReveal } from '../../hooks/useGsapMotion';

export function ErrorPage() {
  const pageRef = useRef(null);

  useGsapReveal(pageRef);
  useGsapPulse(pageRef);
  useGsapHover(pageRef);

  return (
    <div ref={pageRef} className="storefront-theme relative min-h-screen overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-fixed bg-[var(--site-surface)]" />
      <div className="absolute inset-0 bg-fixed bg-gradient-to-br from-[var(--site-brand-primary)]/40 via-[var(--site-brand-primary)] to-[var(--site-brand-primary)] mix-blend-screen" />

      <Navigation />

      <main className="relative z-10 flex min-h-[calc(100vh-8rem)] items-center justify-center px-6 py-16">
        <div className="mx-auto max-w-4xl text-center">
          {/* Animated Content */}
          <div data-gsap-reveal>
            {/* 404 Number */}
            <div className="mb-8">
              <h1 className="text-8xl font-bold bg-gradient-to-r from-[var(--site-brand-primary-light)] via-[var(--site-brand-secondary)] to-[var(--site-brand-accent)] bg-clip-text text-transparent sm:text-9xl">
                404
              </h1>
            </div>

            {/* Error Message */}
            <div className="mb-12 space-y-6">
              <h2 className="text-3xl font-bold sm:text-4xl">Page Not Found</h2>
              <p className="mx-auto max-w-2xl text-lg text-[var(--site-text-muted)] leading-relaxed">
                The page you're looking for seems to have wandered off into the quantum field.
                Don't worry, even in the multiverse of possibilities, we can guide you back home.
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a
                href="/"
                data-gsap-hover
                className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-[var(--site-brand-primary-light)] bg-[var(--site-brand-primary)] px-8 py-3 text-base font-semibold text-[var(--site-on-primary)] shadow-xl hover:border-[var(--site-border)] hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary-light)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--site-background)]"
              >
                Return Home
              </a>
              {/* <a
                href="#contact"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-8 py-3 text-base font-semibold text-[var(--site-text)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--site-brand-primary-light)] hover:bg-[var(--site-surface)]/10 hover:text-[var(--site-brand-primary-light-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary-light)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--site-background)]"
              >
                Contact Support
              </a> */}
            </div>

            {/* Decorative Elements */}
            <div className="mt-16 flex justify-center">
              <div className="flex space-x-2">
                <div data-gsap-pulse className="h-2 w-2 rounded-full bg-[var(--site-brand-primary-light)]"></div>
                <div data-gsap-pulse data-gsap-delay="0.2" className="h-2 w-2 rounded-full bg-[var(--site-brand-secondary)]"></div>
                <div data-gsap-pulse data-gsap-delay="0.4" className="h-2 w-2 rounded-full bg-[var(--site-brand-accent)]"></div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
