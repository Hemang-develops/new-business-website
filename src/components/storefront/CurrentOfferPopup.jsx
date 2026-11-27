import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Megaphone, X } from "lucide-react";
import { useSiteSettings } from "@/context/SiteSettingsContext";

const getLocalDayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const isAllowedHref = (href) => {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const CurrentOfferPopup = () => {
  const { pathname } = useLocation();
  const { settings } = useSiteSettings();
  const offer = settings?.currentOfferPopup;
  const [displayMode, setDisplayMode] = useState("hidden");
  const [dontShowToday, setDontShowToday] = useState(false);
  const dialogRef = useRef(null);
  const offerSignature = useMemo(() => [offer?.title, offer?.message, offer?.ctaLabel, offer?.ctaHref, offer?.imageUrl].join("|"), [
    offer?.title,
    offer?.message,
    offer?.ctaLabel,
    offer?.ctaHref,
    offer?.imageUrl,
  ]);
  const dismissalKey = `current-offer-dismissed:${encodeURIComponent(offerSignature)}`;
  const isPrivateRoute = pathname.startsWith("/admin") || pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");
  const isActionRoute = pathname.startsWith("/buy/") || pathname.startsWith("/courses/access/") || pathname === "/unsubscribe";

  useEffect(() => {
    if (!settings) return;
    if (!offer?.enabled || !offer.title) {
      setDisplayMode("hidden");
      return;
    }

    let dismissedToday = false;
    try {
      dismissedToday = localStorage.getItem(dismissalKey) === getLocalDayKey();
    } catch {
      dismissedToday = false;
    }
    setDisplayMode(dismissedToday ? "hidden" : "open");
    setDontShowToday(false);
  }, [dismissalKey, offer?.enabled, offer?.title, settings]);

  const closePopup = () => {
    if (dontShowToday) {
      try {
        localStorage.setItem(dismissalKey, getLocalDayKey());
      } catch {
        // The popup still closes for this page view if storage is unavailable.
      }
      setDisplayMode("hidden");
    } else {
      setDisplayMode("minimized");
    }
    setDontShowToday(false);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (displayMode === "open" && dialog && !dialog.open) dialog.showModal();
    if (displayMode !== "open" && dialog?.open) dialog.close();
  }, [displayMode]);

  if (isPrivateRoute || isActionRoute || displayMode === "hidden") return null;

  if (displayMode === "minimized") {
    return (
      <button
        type="button"
        onClick={() => setDisplayMode("open")}
        className="fixed bottom-5 right-5 z-50 inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-background)] px-5 text-sm font-semibold text-[var(--site-text)] shadow-xl transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-surface)]"
      >
        <Megaphone className="h-4 w-4 text-[var(--site-brand-primary-text)]" />
        Current offer
      </button>
    );
  }

  const href = String(offer.ctaHref || "").trim();
  const cta = isAllowedHref(href)
    ? href.startsWith("/")
      ? <Link to={href} onClick={closePopup} className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)]">{offer.ctaLabel || "Explore the offer"}</Link>
      : <a href={href} target="_blank" rel="noreferrer" onClick={closePopup} className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)]">{offer.ctaLabel || "Explore the offer"}</a>
    : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="current-offer-title"
      aria-describedby={offer.message ? "current-offer-message" : undefined}
      onCancel={(event) => { event.preventDefault(); closePopup(); }}
      onClick={(event) => { if (event.target === event.currentTarget) closePopup(); }}
      className="fixed inset-0 z-[100] m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto border-0 bg-transparent p-0 text-[var(--site-text)] backdrop:bg-black/55 backdrop:backdrop-blur-sm"
    >
      <section className="relative rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)] p-6 shadow-2xl sm:p-8">
        <button type="button" onClick={closePopup} aria-label="Minimize current offer" className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)] hover:text-[var(--site-text)]">
          <X className="h-5 w-5" />
        </button>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--site-brand-primary-text)]">Current offer</p>
        <h2 id="current-offer-title" className="mt-3 pr-8 text-2xl font-semibold text-[var(--site-text)] sm:text-3xl">{offer.title}</h2>
        {offer.imageUrl ? <img src={offer.imageUrl} alt="" className="mt-5 max-h-64 w-full rounded-xl object-cover" /> : null}
        {offer.message ? <p id="current-offer-message" className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-[var(--site-text-muted)]">{offer.message}</p> : null}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <label className="flex max-w-full items-start gap-2 text-sm text-[var(--site-text-muted)]">
            <input type="checkbox" checked={dontShowToday} onChange={(event) => setDontShowToday(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--site-brand-primary)]" />
            <span>Don’t show this again today</span>
          </label>
          {cta}
        </div>
      </section>
    </dialog>
  );
};

export default CurrentOfferPopup;
