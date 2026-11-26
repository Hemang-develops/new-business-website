import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';

const CONSENT_COOKIE_KEY = 'site-cookie-consent';
const CONSENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const readConsentCookie = () => {
  if (typeof document === 'undefined') return false;

  return document.cookie
    .split(';')
    .map((cookie) => cookie.trim())
    .some((cookie) => cookie.startsWith(`${CONSENT_COOKIE_KEY}=`));
};

const setConsentCookie = () => {
  const isSecure = window.location.protocol === 'https:';
  document.cookie = `${CONSENT_COOKIE_KEY}=accepted; path=/; max-age=${CONSENT_COOKIE_MAX_AGE}; SameSite=Lax${isSecure ? '; Secure' : ''}`;
};

const CookieConsentBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (readConsentCookie()) return;

    const revealBanner = () => {
      window.setTimeout(() => setIsVisible(true), 300);
    };

    if (document.readyState === 'complete') {
      revealBanner();
      return;
    }

    window.addEventListener('load', revealBanner, { once: true });
    return () => window.removeEventListener('load', revealBanner);
  }, []);

  const handleAccept = () => {
    setConsentCookie();
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className={`storefront-theme fixed bottom-0 left-0 right-0 z-[60] transition-all duration-500 ease-out ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`}>
      <div className="border-t border-[var(--site-border)] bg-gradient-to-r from-[var(--site-brand-primary)]/95 to-[var(--site-brand-primary)]/95 px-5 py-4 backdrop-blur-xl sm:px-8 lg:px-10">
        <div className="mx-auto max-w-5xl flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--site-brand-primary)]/15 flex-shrink-0">
              <Cookie className="h-5 w-5 text-[var(--site-brand-primary-text)]" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-[var(--site-on-primary)] leading-5">
                We use cookies to enhance your experience. Functional cookies are required for checkout, themes, and admin features.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
            <a href="/cookie-policy" className="text-sm font-medium text-[var(--site-brand-primary-text)] transition hover:text-[var(--site-brand-accent-text)] underline underline-offset-2">
              Cookie settings
            </a>
            <button
              onClick={handleAccept}
              className="rounded-full bg-[var(--site-brand-primary)] px-5 py-2 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
            >
              Accept all
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsentBanner;
