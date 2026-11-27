import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

import { getBrowserRegion, getCountries, getUserCountry, getUsdRates } from "../../../services/marketData";
import { formatAmountFromMajor, getRoundedLocalizedUsdAmount, parseUsdAmount } from "../../../services/pricing";
import PaymentSection, { PaymentHelpSection } from "./PaymentSection";
import HorizontalCard from "../../../components/common/HorizontalCard";
import { Input } from "../../../components/ui/input";
import { Textarea } from "../../../components/ui/textarea";
import { useToast } from "../../../context/ToastContext";
import { supabase } from "../../../supabase-client";
import { Skeleton } from "../../../components/ui/skeleton";
import OfferingHero from "../../../components/storefront/OfferingHero";
import RichTextContent from "../../../components/ui/RichTextContent";
import BookingEmbed from "@/components/storefront/BookingEmbed";
import ProductRibbon from "@/components/storefront/ProductRibbon";
import CustomerReviewForm from "@/components/storefront/CustomerReviewForm";
import { useAuth } from "@/context/AuthContext";

const fallbackCountryData = [
  { name: "India", code: "IN", currencies: ["INR"] },
  { name: "United States", code: "US", currencies: ["USD"] },
  { name: "Canada", code: "CA", currencies: ["CAD"] },
  { name: "United Kingdom", code: "GB", currencies: ["GBP"] },
];

const getSaleRibbonLabel = (item, localCurrency, usdRates) => {
  const regular = parseUsdAmount(item.regularPrice?.usd);
  const sale = parseUsdAmount(item.price?.usd);
  if (!(regular > sale && sale > 0)) return "";
  if (item.saleBadgeType === "amount") {
    const saved = getRoundedLocalizedUsdAmount(regular - sale, localCurrency, usdRates);
    return Number.isFinite(saved) ? `Save ${formatAmountFromMajor(saved, localCurrency)}` : `Save $${(regular - sale).toFixed(2)}`;
  }
  return `${Math.round(((regular - sale) / regular) * 100)}% off`;
};

const BookingNextStepBanner = ({ item }) => (
  <div className="rounded-3xl border border-(--site-brand-primary)/40 bg-(--site-brand-primary)/10 p-6 text-sm leading-relaxed text-(--site-brand-primary-text) shadow-inner backdrop-blur">
    <p className="text-xs font-semibold uppercase tracking-[0.3em]">Next step unlocked</p>
    <p className="mt-3">
      Your payment for {item.title} is confirmed. Use the booking section below to choose your session time.
    </p>
  </div>
);

const CourseAccessBanner = ({ accessUrl }) => {
  if (!accessUrl) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 p-6 text-sm leading-relaxed text-[var(--site-brand-primary-text)] shadow-inner backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.3em]">Course access ready</p>
      <p className="mt-3">
        Your private course link is ready. It has also been sent to your email.
      </p>
      <a
        href={accessUrl}
        className="mt-5 inline-flex rounded-full border border-[var(--site-brand-primary)]/50 bg-[var(--site-brand-primary)] px-5 py-2 text-sm font-semibold text-[var(--site-on-primary)]"
      >
        Open your course
      </a>
    </div>
  );
};
const PaymentSuccessBanner = () => (
  <div className="rounded-3xl border-2 border-[var(--site-brand-primary)] bg-[var(--site-brand-primary)]/20 p-8 text-center text-[var(--site-text)] shadow-lg backdrop-blur">
    <div className="mb-4 text-4xl">&#x2705;</div>
    <h3 className="text-xl font-bold text-[var(--site-brand-primary-text)]">Payment Successful!</h3>
    <p className="mt-2 text-base">
      Your order is confirmed. Check your email for your receipt and course-access link, if your offering includes one.
    </p>
  </div>
);
const DetailSection = ({ detailsSections }) => {
  if (!detailsSections?.length) {
    return null;
  }

  return (
    <section className="space-y-8">
      {detailsSections?.map((section) => (
        <div key={section.heading} className="space-y-4 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-8 backdrop-blur">
          <h3 className="text-lg font-semibold text-[var(--site-text)]">{section.heading}</h3>
          {section.description && <RichTextContent value={section.description} className="text-base leading-relaxed text-[var(--site-text-muted)]" />}
          {section.items && (
            <ul className="space-y-3 text-sm leading-relaxed text-[var(--site-text-muted)]">
              {section.items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1 block h-1.5 w-1.5 rounded-full bg-[var(--site-brand-primary)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
};

const ReviewAvatar = ({ entry }) => {
  if (entry.imageUrl) {
    return (
      <img
        src={entry.imageUrl}
        alt={entry.imageAlt || entry.author || entry.heading || "Client review"}
        className="h-14 w-14 rounded-2xl object-cover"
        loading="lazy"
      />
    );
  }

  const initial = (entry.author || entry.heading || "R").replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase() || "R";
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--site-brand-primary)]/15 text-lg font-semibold text-[var(--site-brand-primary-light-text)]">
      {initial}
    </div>
  );
};

const SuccessStory = ({ successStory, reviews }) => {
  const reviewItems = reviews?.length ? reviews : successStory ? [successStory] : [];
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setActiveReviewIndex(0);
  }, [reviews, successStory]);

  useEffect(() => {
    if (reviewItems.length < 2 || isPaused) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveReviewIndex((index) => (index + 1) % reviewItems.length);
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [isPaused, reviewItems.length]);

  if (!reviewItems.length) {
    return null;
  }

  return (
    <section className="space-y-5" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--site-brand-primary-text)]">Client reviews</p>
        <h2 className="text-2xl font-semibold text-[var(--site-text)]">What clients are saying</h2>
      </div>
      {[reviewItems[activeReviewIndex]].map((entry, index) => (
        <article
          key={`${entry.author || "review"}-${index}`}
          className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 text-[var(--site-text)] shadow-lg sm:p-8"
        >
          <div className="flex items-start gap-4">
            <ReviewAvatar entry={entry} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--site-brand-primary-text)]">
                {entry.heading || "Client result"}
              </p>
              {entry.rating ? <p className="mt-2 tracking-widest text-[var(--site-brand-primary-text)]" aria-label={`${entry.rating} out of 5 stars`}>{"★".repeat(entry.rating)}{"☆".repeat(5 - entry.rating)}</p> : null}
              {entry.author ? <p className="mt-1 text-sm font-semibold text-[var(--site-text)]">{entry.author}</p> : null}
            </div>
          </div>
          <p className="mt-5 text-lg leading-relaxed text-[var(--site-text)]">"{entry.quote?.replace(/<[^>]*>?/gm, '')}"</p>
          {entry.imageUrl ? (
            <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]">
              <img
                src={entry.imageUrl}
                alt={entry.imageAlt || entry.author || entry.heading || "Client review"}
                className="h-56 w-full object-cover"
                loading="lazy"
              />
            </div>
          ) : null}
        </article>
      ))}
      {reviewItems.length > 1 ? (
        <div className="flex items-center justify-center gap-3" aria-label="Review carousel controls">
          <button type="button" onClick={() => setActiveReviewIndex((activeReviewIndex - 1 + reviewItems.length) % reviewItems.length)} className="rounded-full border border-[var(--site-border)] p-2 text-[var(--site-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)]" aria-label="Previous review">
            <ArrowRight className="h-4 w-4 rotate-180" />
          </button>
          <span className="text-sm tabular-nums text-[var(--site-text-muted)]" aria-live="polite">{activeReviewIndex + 1} / {reviewItems.length}</span>
          <button type="button" onClick={() => setActiveReviewIndex((activeReviewIndex + 1) % reviewItems.length)} className="rounded-full border border-[var(--site-border)] p-2 text-[var(--site-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)]" aria-label="Next review">
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </section>
  );
};

const OfferCard = ({ item, displayPriceLabel, regularPriceLabel, saleRibbonLabel }) => {
  const [hasImageError, setHasImageError] = useState(false);
  const showImage = Boolean(item.imageUrl) && !hasImageError;
  const isExternal = Boolean(item.external_url);
  const isFree = (!item.price?.usd || parseUsdAmount(item.price.usd) === 0 || item.priceLabel === "Free" || item.is_free);
  const normalizedUsdPrice = parseUsdAmount(item.price?.usd);
  const hasDisplayAmount = isFree || (Boolean(displayPriceLabel) && !isExternal) || (Number.isFinite(normalizedUsdPrice) && normalizedUsdPrice > 0);

  const priceBadgeText = isFree
    ? "FREE"
    : (displayPriceLabel || (item.price?.usd ? `$${item.price.usd} USD` : ""));

  return (
    <article className="relative overflow-hidden w-full rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-6 text-left shadow-lg backdrop-blur transition hover:border-[var(--site-brand-primary)] sm:p-8">
      <ProductRibbon label={saleRibbonLabel || (isFree ? "FREE" : "")} />
      <div className="space-y-4">
        {showImage ? (
          <div className="relative overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/30">
            {isFree && (
              <div className="absolute top-3 left-3 z-10 flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md backdrop-blur-md">
                <Sparkles className="h-3 w-3" />
                <span>Free</span>
              </div>
            )}
            <img
              src={item.imageUrl}
              alt={item.imageAlt || item.title}
              className="h-56 w-full object-cover transition duration-300 hover:scale-[1.02]"
              loading="lazy"
              onError={() => setHasImageError(true)}
            />
          </div>
        ) : null}
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h3 className="text-2xl font-semibold text-[var(--site-text)]">{item.title}</h3>
            {item.subtitle && (
              <p className="mt-1 text-sm font-medium uppercase tracking-[0.3em] text-[var(--site-brand-primary-text)]">{item.subtitle}</p>
            )}
          </div>
          {hasDisplayAmount && (
            <span className={`rounded-full border px-4 py-2 text-sm font-semibold ${
              isFree
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-[var(--site-border)] text-[var(--site-text)]"
            }`}>
              {regularPriceLabel ? <span className="mr-2 text-xs font-normal text-[var(--site-text-muted)] line-through">{regularPriceLabel}</span> : null}{priceBadgeText}
            </span>
          )}
        </div>
        <p className="text-base text-[var(--site-text-muted)]">{item.summary}</p>
      </div>

      <div className="mt-6">
        {isExternal ? (
          <a
            href={item.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-5 py-2 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
          >
            {isFree ? "Claim Free Offer" : "Get Offer"}
            <ExternalLink className="h-4 w-4" />
          </a>
        ) : (
          <Link
            to={`/buy/${item.id}`}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-5 py-2 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
          >
            {isFree ? "Claim Free" : "View details"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </article>
  );
};

export const BuyListView = ({ buySections = [] }) => {
  const browserRegion = useMemo(() => getBrowserRegion(), []);
  const [localCurrency, setLocalCurrency] = useState("USD");
  const [usdRates, setUsdRates] = useState(null);
  const activeSection = buySections.length === 1 ? buySections[0] : null;

  useEffect(() => {
    let isMounted = true;
    const loadLocaleCurrency = async () => {
      const [countries, userCountry] = await Promise.all([getCountries(), getUserCountry()]);
      const countryCode = userCountry?.countryCode || browserRegion;
      if (!isMounted || !countryCode) {
        return;
      }
      const countryList = countries?.length ? countries : fallbackCountryData;
      const detected = countryList.find((entry) => entry.code === countryCode);
      const currencyCode = detected?.currencies?.[0];
      if (currencyCode) {
        setLocalCurrency(currencyCode.toUpperCase());
      }
    };
    loadLocaleCurrency();
    return () => {
      isMounted = false;
    };
  }, [browserRegion]);

  useEffect(() => {
    let isMounted = true;
    const loadRates = async () => {
      const rates = await getUsdRates();
      if (isMounted && rates) {
        setUsdRates(rates);
      }
    };
    loadRates();
    return () => {
      isMounted = false;
    };
  }, []);
  return (
    <main className="relative z-10">
      {activeSection && <OfferingHero section={activeSection} />}

      {buySections.map((section) => (
        <section key={section.id} id={section.id} className="bg-[var(--site-background)] py-16">
          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.35em] text-[var(--site-brand-primary-text)]">{section.title}</p>
              <RichTextContent value={section.description} className="mt-4 text-lg text-[var(--site-text-muted)]" />
            </div>
            <div className={activeSection ? "mt-12 grid auto-rows-fr gap-8 md:grid-cols-2" : "mt-12 flex flex-col gap-10"}>
              {section.items.map((item) => {
                const isExternal = Boolean(item.external_url);
                const isFree = (!item.price?.usd || parseUsdAmount(item.price.usd) === 0 || item.priceLabel === "Free" || item.is_free);
                const usdPrice = parseUsdAmount(item.price?.usd);
                let displayPriceLabel = "";
                if (Number.isFinite(usdPrice)) {
                  const roundedLocal = getRoundedLocalizedUsdAmount(usdPrice, localCurrency, usdRates);
                  if (Number.isFinite(roundedLocal)) {
                    displayPriceLabel = formatAmountFromMajor(roundedLocal, localCurrency);
                  }
                }
                const computedPriceLabel = isFree ? "Free" : (isExternal ? "" : (displayPriceLabel || (item.priceLabel === "0" ? "" : item.priceLabel)));
                const saleRibbonLabel = getSaleRibbonLabel(item, localCurrency, usdRates);
                const regularUsd = parseUsdAmount(item.regularPrice?.usd);
                const regularLocal = regularUsd > 0 ? getRoundedLocalizedUsdAmount(regularUsd, localCurrency, usdRates) : null;
                const regularPriceLabel = Number.isFinite(regularLocal)
                  ? formatAmountFromMajor(regularLocal, localCurrency)
                  : regularUsd > 0 ? formatAmountFromMajor(regularUsd, "USD") : "";
                const cardSaleRibbonLabel = saleRibbonLabel || (regularPriceLabel ? "SALE" : "");
                const computedButtonText = isExternal ? (isFree ? "Claim Free Offer" : "Get Offer") : isFree ? "Claim Free" : "View details";
                const computedButtonLink = isExternal ? item.external_url : `/buy/${item.id}`;

                if (activeSection) {
                  return (
                    <div key={item.id} className="h-full">
                      <HorizontalCard
                        image={item.imageUrl || ""}
                        imageAlt={item.imageAlt || item.title}
                        title={item.title}
                        subtitle={item.subtitle}
                        description={item.summary || item.longDescription || ""}
                        priceLabel={computedPriceLabel}
                        regularPriceLabel={regularPriceLabel}
                        saleRibbonLabel={cardSaleRibbonLabel}
                        buttonLink={computedButtonLink}
                        buttonText={computedButtonText}
                        maxDescriptionLength={240}
                        clickableCard
                        isFree={isFree}
                      />
                    </div>
                  );
                }
                return <OfferCard key={item.id} item={item} displayPriceLabel={computedPriceLabel} regularPriceLabel={regularPriceLabel} saleRibbonLabel={saleRibbonLabel} />;
              })}
            </div>
          </div>
        </section>
      ))}
    </main>
  );
};

export const BuyDetailView = ({ item, checkoutStatus, isVerifiedPayment = false, offeringsIndex = {} }) => {
  const [hasImageError, setHasImageError] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isFreeClaimOpen, setIsFreeClaimOpen] = useState(false);
  const [isClaimedLocally, setIsClaimedLocally] = useState(false);
  const [isBookingDialogOpen, setIsBookingDialogOpen] = useState(false);
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();
  const [userCourseAccess, setUserCourseAccess] = useState(null);
  const [isLoadingCourse, setIsLoadingCourse] = useState(false);
  const browserRegion = useMemo(() => getBrowserRegion(), []);
  const [localCurrency, setLocalCurrency] = useState("");
  const [usdRates, setUsdRates] = useState(null);

  const lastCheckoutToastRef = useRef("");
  const { section } = offeringsIndex[item.id] || {};

  useEffect(() => {
    let isMounted = true;
    Promise.all([getCountries(), getUserCountry()]).then(([countries, userCountry]) => {
      const countryCode = userCountry?.countryCode || browserRegion;
      const countryList = countries?.length ? countries : fallbackCountryData;
      const currency = countryList.find((entry) => entry.code === countryCode)?.currencies?.[0];
      if (isMounted && currency) setLocalCurrency(currency.toUpperCase());
    });
    return () => { isMounted = false; };
  }, [browserRegion]);

  useEffect(() => {
    let isMounted = true;
    getUsdRates().then((rates) => {
      if (isMounted && rates) setUsdRates(rates);
    });
    return () => { isMounted = false; };
  }, []);

  // Check if user already has access to this course
  useEffect(() => {
    if (!isAuthenticated || !user?.email) {
      console.log("[BuyDetailView] Not checking course access - isAuthenticated:", isAuthenticated, 'user?.email:', user?.email);
      return;
    }

    const checkCourseAccess = async () => {
      setIsLoadingCourse(true);
      console.log("[BuyDetailView] Checking course access for email:", user.email, 'offering ID:', item.id);
      try {
        const { getUserCourseByOfferingId } = await import("../../../services/userCourses");
        const access = await getUserCourseByOfferingId(user.email, item.id, user.id);
        console.log("[BuyDetailView] Course access result:", access);
        setUserCourseAccess(access);
      } catch (error) {
        console.error("[BuyDetailView] Error checking course access:", error);
      } finally {
        setIsLoadingCourse(false);
      }
    };

    checkCourseAccess();
  }, [isAuthenticated, user?.email, item.id]);

  useEffect(() => {
    if (!checkoutStatus) {
      lastCheckoutToastRef.current = "";
      return;
    }
    const normalized = checkoutStatus.toLowerCase();
    if (lastCheckoutToastRef.current === normalized) {
      return;
    }
    lastCheckoutToastRef.current = normalized;
    if (normalized === "success") {
      toast.success(`Your order for ${item.title} is confirmed.`, "Payment confirmed");
      return;
    }
    if (normalized === "cancel") {
      toast.info("Checkout was cancelled. You can restart it anytime from this page.", "Checkout cancelled");
    }
  }, [checkoutStatus, item.title, toast]);

  const hasCheckout = Boolean(item.checkoutOptions);
  const bookingEnabled = Boolean(item.booking?.enabled);
  const isPaymentSuccessful = String(checkoutStatus || "").toLowerCase() === "success";
  const bookingUnlocked = bookingEnabled && (!hasCheckout || isVerifiedPayment);
  useEffect(() => {
    setIsBookingDialogOpen(Boolean(bookingEnabled && hasCheckout && isPaymentSuccessful && isVerifiedPayment));
  }, [bookingEnabled, hasCheckout, isPaymentSuccessful, isVerifiedPayment, item.id]);

  const isExternal = Boolean(item.external_url);
  const isFree = (!item.price?.usd || parseUsdAmount(item.price.usd) === 0 || item.priceLabel === "Free" || item.is_free);

  const accessSummary = item.fulfillmentMode === "digital" && item.digitalDeliveryType === "course"
    ? item.accessExpiryDays ? `${item.accessExpiryDays}-day access` : "Lifetime access"
    : "";
  const hasActiveCourseAccess = Boolean(userCourseAccess?.isActive);
  const hasExpiredCourseAccess = Boolean(userCourseAccess && !userCourseAccess.isActive);
  const usdPrice = parseUsdAmount(item.price?.usd);
  const regularUsdPrice = parseUsdAmount(item.regularPrice?.usd);
  const localPrice = usdPrice == null ? null : localCurrency === "USD"
    ? usdPrice
    : usdRates?.[localCurrency] ? usdPrice * usdRates[localCurrency] : null;
  const priceSummary = isExternal
    ? ""
    : isFree
      ? "Free"
      : Number.isFinite(localPrice) && localCurrency
        ? formatAmountFromMajor(localPrice, localCurrency)
        : "";
  const regularLocalPrice = regularUsdPrice == null ? null : localCurrency === "USD"
    ? regularUsdPrice
    : usdRates?.[localCurrency] ? regularUsdPrice * usdRates[localCurrency] : null;
  const regularPriceSummary = Number.isFinite(regularLocalPrice) && localCurrency
    ? formatAmountFromMajor(regularLocalPrice, localCurrency)
    : "";
  const saleRibbonLabel = getSaleRibbonLabel(item, localCurrency, usdRates);
  const canStartCheckout = !isExternal && !isFree && !isLoadingCourse && !hasActiveCourseAccess && !bookingUnlocked && !(isPaymentSuccessful && hasCheckout && !hasExpiredCourseAccess);
  const canClaimFree = !isExternal && isFree && !isLoadingCourse && !hasActiveCourseAccess && !isClaimedLocally;

  return (
    <main className={`relative z-10 ${canStartCheckout || canClaimFree || isExternal ? "pb-32 sm:pb-28" : ""}`}>
      <section
        className="storefront-screen-section relative min-h-screen min-h-[100svh] items-center bg-[var(--site-background)] px-6"
      >
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-[var(--site-brand-primary-text)]">{section?.title}</p>
              {isFree && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Sparkles className="h-3 w-3" /> Free Offer
                </span>
              )}
            </div>
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-[var(--site-text)] sm:text-6xl">
              {item.title}
            </h1>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--site-border)] bg-transparent">
            <ProductRibbon label={saleRibbonLabel} />
            {item.imageUrl && !hasImageError ? (
              <img
                src={item.imageUrl}
                alt={item.imageAlt || item.title}
                className="aspect-[16/9] w-full object-cover"
                onError={() => setHasImageError(true)}
              />
            ) : (
              <div aria-hidden="true" className="aspect-[4/3]" />
            )}
          </div>

          <div className="space-y-6">
            <RichTextContent
              value={item.longDescription || item.summary}
              className="max-w-4xl text-base leading-relaxed text-[var(--site-text-muted)] sm:text-lg"
            />
            {canStartCheckout ? (
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(true)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--site-brand-primary)] px-6 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
              >
                I'm ready to join <ArrowRight className="h-4 w-4" />
              </button>
            ) : isExternal ? (
              <a
                href={item.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--site-brand-primary)] px-6 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
              >
                {isFree ? "Claim Free Offer" : "Get Offer"} on External Site <ExternalLink className="h-4 w-4" />
              </a>
            ) : canClaimFree ? (
              <button
                type="button"
                onClick={() => setIsFreeClaimOpen(true)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--site-brand-primary)] px-6 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
              >
                Claim for Free <ArrowRight className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="bg-[var(--site-background)] px-6 pb-36 pt-12 sm:pb-40">
        <div className="mx-auto max-w-5xl space-y-10">
          {bookingUnlocked && hasCheckout ? <BookingNextStepBanner item={item} /> : null}
          {canStartCheckout ? (
            <button type="button" onClick={() => setIsCheckoutOpen(true)} aria-label={`I'm ready to join ${item.title}${accessSummary ? `, ${accessSummary}` : ""}${priceSummary ? `, ${priceSummary}` : ""}`} className="w-full rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 text-left text-[var(--site-text)] shadow-lg transition hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 sm:gap-8">
              <span className="font-serif text-2xl font-semibold text-[var(--site-brand-primary-light-text)] sm:text-3xl">I'm ready to join</span>
              <p className="min-w-0 flex-1 border-l border-[var(--site-border)] pl-5 text-sm text-[var(--site-text-muted)] sm:pl-7 sm:text-base">
                {item.title}{accessSummary ? ` — ${accessSummary.toLowerCase()}` : ""}
              </p>
                {priceSummary ? <p className="font-serif text-right text-2xl font-bold text-[var(--site-brand-primary-light-text)] sm:text-3xl">{saleRibbonLabel ? <span className="mr-2 inline-block rounded-full bg-[var(--site-brand-accent)] px-2 py-1 align-middle font-sans text-xs text-[var(--site-on-primary)]">{saleRibbonLabel}</span> : null}{regularPriceSummary ? <span className="mr-2 text-base font-normal text-[var(--site-text-muted)] line-through">{regularPriceSummary}</span> : null}{priceSummary}</p> : null}
            </div>
            </button>
          ) : isExternal ? (
            <a href={item.external_url} target="_blank" rel="noopener noreferrer" className="block w-full rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 text-left text-[var(--site-text)] shadow-lg transition hover:shadow-xl sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 sm:gap-8">
              <span className="font-serif text-2xl font-semibold text-[var(--site-brand-primary-light-text)] sm:text-3xl">External Resource</span>
              <p className="min-w-0 flex-1 border-l border-[var(--site-border)] pl-5 text-sm text-[var(--site-text-muted)] sm:pl-7 sm:text-base">
                {item.title} — Hosted on external site
              </p>
              <span className="inline-flex items-center gap-1.5 font-serif text-lg font-bold text-[var(--site-brand-primary-text)]">
                Visit Resource <ExternalLink className="h-4 w-4" />
              </span>
            </div>
            </a>
          ) : canClaimFree ? (
            <button type="button" onClick={() => setIsFreeClaimOpen(true)} className="w-full rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 text-left text-[var(--site-text)] shadow-lg transition hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 sm:gap-8">
              <span className="font-serif text-2xl font-semibold text-[var(--site-brand-primary-light-text)] sm:text-3xl">Free Access</span>
              <p className="min-w-0 flex-1 border-l border-[var(--site-border)] pl-5 text-sm text-[var(--site-text-muted)] sm:pl-7 sm:text-base">
                {item.title} — Instant email access
              </p>
              <p className="font-serif text-2xl font-bold text-emerald-500 sm:text-3xl">FREE</p>
            </div>
            </button>
          ) : null}

          {userCourseAccess || (bookingEnabled && bookingUnlocked) || (isPaymentSuccessful && hasCheckout) ? (
            <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)] p-5 text-[var(--site-text)]">
              {userCourseAccess ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[var(--site-brand-primary-light-text)]">{userCourseAccess.isActive ? "Course access is active" : "Course access has expired"}</h3>
                    {userCourseAccess.expiresAt ? <p className="mt-1 text-sm text-[var(--site-text-muted)]">{userCourseAccess.isActive ? "Access valid until" : "Access expired on"} {new Date(userCourseAccess.expiresAt).toLocaleDateString()}.</p> : null}
                    {!userCourseAccess.isActive ? <p className="mt-1 text-sm text-[var(--site-text-muted)]">Choose the purchase option above to renew access.</p> : null}
                  </div>
                  {userCourseAccess.isActive ? <a href={userCourseAccess.accessUrl} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]">Open course <ArrowRight className="h-4 w-4" /></a> : null}
                </div>
              ) : bookingEnabled && bookingUnlocked ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[var(--site-brand-primary-light-text)]">Your payment is confirmed</h3>
                    <p className="mt-1 text-sm text-[var(--site-text-muted)]">Choose a time for your {item.booking.durationMinutes ? `${item.booking.durationMinutes}-minute ` : ""}session.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBookingDialogOpen(true)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]"
                  >
                    <CalendarDays className="h-4 w-4" /> Book your session
                  </button>
                </div>
              ) : (
                <PaymentSuccessBanner />
              )}
            </div>
          ) : null}

          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] lg:gap-16">
            <div className="space-y-8">
              <SuccessStory successStory={item.successStory} reviews={item.reviews} />
              {!hasActiveCourseAccess && !bookingUnlocked && !(isPaymentSuccessful && hasCheckout && !hasExpiredCourseAccess) ? <PaymentHelpSection item={item} /> : null}
            </div>
            <div className="text-[var(--site-text)]">
              <CustomerReviewForm offeringId={item.id} />
            </div>
          </div>

          <DetailSection detailsSections={item.detailsSections} />
          {item.purchase && (
            <div className="space-y-4 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 text-[var(--site-text)] sm:p-8">
              <h3 className="font-serif text-xl font-semibold text-[var(--site-brand-primary-light-text)]">Need help accessing your files?</h3>
              <p className="text-sm leading-relaxed text-[var(--site-text-muted)]">
                If the automated download doesn't land in your inbox within a few minutes, tap the button below and we'll resend it manually.
              </p>
              <a
                href={item.purchase.link}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-5 py-2 text-sm font-semibold text-[var(--site-brand-primary-light-text)] transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
              >
                {item.purchase.label}
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          )}
        </div>
      </section>

      {canStartCheckout ? (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--site-border)] bg-[var(--site-background)]/95 px-6 py-3 shadow-lg backdrop-blur sm:py-4">
            <div className="mx-auto flex w-full max-w-5xl px-6 items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate font-serif text-lg font-semibold text-[var(--site-brand-primary-light-text)] sm:text-2xl">{item.title}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--site-text-muted)] sm:text-sm">
                  {saleRibbonLabel ? <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">{saleRibbonLabel}</span> : null}
                  {regularPriceSummary ? <span className="line-through">{regularPriceSummary}</span> : null}
                  {priceSummary ? <span className="font-semibold text-[var(--site-brand-primary-text)]">{priceSummary}</span> : null}
                  {accessSummary ? <span>{accessSummary}</span> : null}
                </div>
              </div>
              <button type="button" onClick={() => setIsCheckoutOpen(true)} className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-[var(--site-brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)] sm:px-8 sm:text-sm">
                Join now
              </button>
            </div>
          </div>
          <CheckoutDialog
            item={item}
            open={isCheckoutOpen}
            onOpen={() => setIsCheckoutOpen(true)}
            onClose={() => setIsCheckoutOpen(false)}
          />
        </>
      ) : isExternal ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--site-border)] bg-[var(--site-background)]/95 px-6 py-3 shadow-lg backdrop-blur sm:py-4">
          <div className="mx-auto flex w-full max-w-5xl px-6 items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-serif text-lg font-semibold text-[var(--site-brand-primary-light-text)] sm:text-2xl">{item.title}</p>
              <p className={`mt-0.5 text-xs sm:text-sm ${isFree ? "font-semibold text-emerald-500" : "text-[var(--site-text-muted)]"}`}>
                {isFree ? "Free Offer" : "External Resource"}
              </p>
            </div>
            <a
              href={item.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] sm:px-8 sm:text-sm"
            >
              {isFree ? "Claim Free Offer" : "Get Offer"} <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : canClaimFree ? (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--site-border)] bg-[var(--site-background)]/95 px-6 py-3 shadow-lg backdrop-blur sm:py-4">
            <div className="mx-auto flex w-full max-w-5xl px-6 items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate font-serif text-lg font-semibold text-[var(--site-brand-primary-light-text)] sm:text-2xl">{item.title}</p>
                <p className="mt-0.5 text-xs text-emerald-500 font-semibold sm:text-sm">
                  {["FREE", accessSummary].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFreeClaimOpen(true)}
                className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-[var(--site-brand-primary)] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] sm:px-8 sm:text-sm"
              >
                Claim for Free
              </button>
            </div>
          </div>
          <FreeClaimDialog
            item={item}
            open={isFreeClaimOpen}
            onClose={() => setIsFreeClaimOpen(false)}
            onSuccess={() => setIsClaimedLocally(true)}
          />
        </>
      ) : null}
      {bookingEnabled && hasCheckout ? (
        <BookingDialog
          item={item}
          open={isBookingDialogOpen && bookingUnlocked}
          onClose={() => setIsBookingDialogOpen(false)}
        />
      ) : null}
    </main>
  );
};

const BookingDialog = ({ item, open, onClose }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      aria-labelledby="booking-dialog-title"
      className="storefront-theme m-auto max-h-[94dvh] w-[min(96vw,64rem)] max-w-none overflow-y-auto rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)] p-3 text-[var(--site-text)] shadow-2xl backdrop:bg-[var(--site-text)]/55 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-4 border-b border-[var(--site-border)] px-2 pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--site-brand-primary-text)]">Booking</p>
          <h2 id="booking-dialog-title" className="mt-1 font-serif text-xl font-semibold text-[var(--site-brand-primary-light-text)] sm:text-2xl">Choose your session time</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close booking" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--site-border)] text-2xl leading-none text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)] hover:text-[var(--site-text)]">×</button>
      </div>
      <BookingEmbed item={item} />
    </dialog>
  );
};

const CheckoutDialog = ({ item, open, onOpen, onClose }) => {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const closeForRazorpay = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      aria-labelledby="checkout-dialog-title"
      className="storefront-theme m-auto max-h-[92dvh] w-[min(94vw,48rem)] max-w-none overflow-y-auto rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)] p-4 text-[var(--site-text)] shadow-2xl backdrop:bg-[var(--site-text)]/55 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 id="checkout-dialog-title" className="mt-1 font-serif text-2xl font-semibold text-[var(--site-brand-primary-light-text)]">{item.title}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close checkout" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--site-border)] text-xl text-[var(--site-text-muted)] transition hover:bg-[var(--site-background)] hover:text-[var(--site-text)]">×</button>
      </div>
      <aside className="mb-5 rounded-xl border-2 border-[var(--site-brand-accent)] bg-[var(--site-surface)] p-4 text-[var(--site-text)] sm:p-5" aria-label="Important community notice">
        <h2 className="font-serif text-base font-bold uppercase tracking-[0.12em] text-[var(--site-brand-accent-text)]">Important</h2>
        <p className="mt-2 text-sm leading-relaxed">
          This is an <strong className="text-[var(--site-brand-accent-text)]">educational community</strong>. This is <strong className="text-[var(--site-brand-accent-text)]">not</strong> a place to create intimate, romantic, or personal relationships with Nehal Patel. Anyone joining for personal access, romantic interest, or any reason outside of genuine learning will be removed without refund.
        </p>
      </aside>
      <PaymentSection item={item} onRazorpayOpen={closeForRazorpay} onRazorpayDismiss={onOpen} />
    </dialog>
  );
};

const FreeClaimDialog = ({ item, open, onClose, onSuccess }) => {
  const dialogRef = useRef(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [claimResult, setClaimResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const toast = useToast();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setClaimResult(null);
      setErrorMsg("");
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const { data, error } = await supabase.rpc("claim_free_offering", {
        target_offering_id: item.id,
        claimant_email: cleanEmail,
        claimant_name: name.trim() || null,
      });

      if (error) {
        // Fallback direct insert if RPC migration hasn't been applied yet
        if (error.code === "PGRST202" || error.code === "42883" || String(error.message || "").includes("function")) {
          const freePaymentId = `free_${item.id}_${Date.now()}`;
          const { error: directError } = await supabase
            .from("storefront_purchases")
            .insert({
              offering_id: item.id,
              customer_email: cleanEmail,
              customer_name: name.trim() || null,
              payment_provider: "free",
              payment_id: freePaymentId,
              amount: 0,
              currency: "USD",
              fulfillment_mode: item.fulfillmentMode || "digital",
              fulfillment_version: Number(item.fulfillmentVersion || 1),
              status: "paid",
              delivery_status: "pending",
            });

          if (directError && directError.code !== "23505") {
            throw directError;
          }

          setClaimResult({
            success: true,
            fulfillment_mode: item.fulfillmentMode,
          });
          toast.success("Free access granted!", "Success");
          onSuccess?.();
          return;
        }
        throw error;
      }

      if (data && data.success === false) {
        setErrorMsg(data.error || "Unable to claim free offering.");
        return;
      }

      setClaimResult(data || { success: true });
      toast.success("Free access granted!", "Success");
      onSuccess?.();
    } catch (err) {
      console.error("Free claim error:", err);
      setErrorMsg(err.message || "Failed to claim offering. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      aria-labelledby="free-claim-dialog-title"
      className="storefront-theme m-auto max-h-[92dvh] w-[min(94vw,32rem)] max-w-none overflow-y-auto rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)] p-6 text-[var(--site-text)] shadow-2xl backdrop:bg-[var(--site-text)]/55 sm:p-8"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2">
            Free Access
          </span>
          <h2 id="free-claim-dialog-title" className="font-serif text-2xl font-semibold text-[var(--site-brand-primary-light-text)]">
            {item.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--site-border)] text-xl text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)] hover:text-[var(--site-text)]"
        >
          ×
        </button>
      </div>

      {claimResult?.success ? (
        <div className="space-y-6 py-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="font-serif text-xl font-bold text-[var(--site-text)]">You're all set!</h3>
            <p className="mt-2 text-sm text-[var(--site-text-muted)]">
              Your free access has been confirmed.
            </p>
          </div>

          {claimResult.delivery_url ? (
            <div className="pt-2">
              <a
                href={claimResult.delivery_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-6 py-3.5 text-sm font-semibold text-[var(--site-on-primary)] shadow-lg transition hover:bg-[var(--site-brand-primary-light)]"
              >
                Download Files <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          ) : claimResult.access_url ? (
            <div className="pt-2">
              <a
                href={claimResult.access_url}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-6 py-3.5 text-sm font-semibold text-[var(--site-on-primary)] shadow-lg transition hover:bg-[var(--site-brand-primary-light)]"
              >
                Open Course <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <p className="text-xs text-[var(--site-text-muted)]">
              Delivery instructions have been registered. You can access your files or dashboard anytime.
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full border border-[var(--site-border)] py-2.5 text-xs font-semibold text-[var(--site-text-muted)] transition hover:text-[var(--site-text)]"
          >
            Close
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-[var(--site-text-muted)]">
            Enter your email to receive instant access. No payment or card required.
          </p>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label htmlFor="claimant-name" className="block text-xs font-medium text-[var(--site-text-muted)] mb-1">
                Your Name (Optional)
              </label>
              <input
                id="claimant-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] px-4 py-2.5 text-sm text-[var(--site-text)] focus:border-[var(--site-brand-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="claimant-email" className="block text-xs font-medium text-[var(--site-text-muted)] mb-1">
                Email Address *
              </label>
              <input
                id="claimant-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] px-4 py-2.5 text-sm text-[var(--site-text)] focus:border-[var(--site-brand-primary)] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-6 py-3.5 text-sm font-semibold text-[var(--site-on-primary)] shadow-lg transition hover:bg-[var(--site-brand-primary-light)] disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Claiming access...
              </>
            ) : (
              <>
                Get Free Access <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}
    </dialog>
  );
};

export const UnknownProduct = () => (
  <main className="relative z-10 flex min-h-[60vh] flex-col items-center justify-center bg-[var(--site-background)] px-6 py-24 text-center text-[var(--site-text-muted)]">
    <h1 className="text-4xl font-bold">Offering not found</h1>
    <p className="mt-4 max-w-xl text-base text-[var(--site-text-muted)]">
      The link you followed is no longer available. Explore the shop to choose a container or ritual that aligns with your current season.
    </p>
    <Link
      to="/#programs"
      className="mt-8 inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-6 py-3 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
    >
      Return to offerings
      <ArrowRight className="h-4 w-4" />
    </Link>
  </main>
);

export const UnknownSection = () => (
  <main className="relative z-10 flex min-h-[60vh] flex-col items-center justify-center bg-[var(--site-background)] px-6 py-24 text-center text-[var(--site-text-muted)]">
    <h1 className="text-4xl font-bold">Offering type not found</h1>
    <p className="mt-4 max-w-xl text-base text-[var(--site-text-muted)]">
      This offering type is no longer available. Return to the shop to explore the current categories and choose the one that fits your season.
    </p>
    <Link
      to="/#programs"
      className="mt-8 inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-6 py-3 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
    >
      Return to offerings
      <ArrowRight className="h-4 w-4" />
    </Link>
  </main>
);

export const OfferCardSkeleton = () => (
  <article className="w-full rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-6 text-left shadow-lg backdrop-blur transition hover:border-[var(--site-brand-primary)] sm:p-8">
    <div className="space-y-4">
      <Skeleton className="h-56 w-full rounded-2xl" />
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="w-1/2 space-y-2">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </div>

        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
      <div className="space-y-2 pt-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
    <div className="mt-6">
      <Skeleton className="h-10 w-36 rounded-full" />
    </div>
  </article>
);

export const BuyListViewSkeleton = () => (
  <main className="relative z-10">
    <section className="relative overflow-hidden bg-[var(--site-background)] py-12 lg:py-24">
      <div className="relative mx-auto max-w-5xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="order-2 space-y-6 lg:order-1">
            <Skeleton className="h-6 w-32 rounded-full bg-[var(--site-surface)]/10" />
            <Skeleton className="h-16 w-3/4 bg-[var(--site-surface)]/10" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full bg-[var(--site-surface)]/5" />
              <Skeleton className="h-4 w-5/6 bg-[var(--site-surface)]/5" />
            </div>
            <Skeleton className="h-14 w-40 rounded-2xl bg-[var(--site-brand-primary)]/20" />
          </div>
          <div className="order-1 lg:order-2">
            <div className="rounded-[2.5rem] border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-4">
              <Skeleton className="aspect-[4/5] w-full rounded-2xl bg-[var(--site-surface)]/5" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="bg-[var(--site-background)] py-16">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-center text-center">
          <Skeleton className="mb-4 h-4 w-24" />
          <Skeleton className="h-5 w-1/2" />
        </div>
        <div className="mt-12 grid auto-rows-fr gap-8 md:grid-cols-2">
          <OfferCardSkeleton />
          <OfferCardSkeleton />
        </div>
      </div>
    </section>
  </main>
);

export const BuyDetailViewSkeleton = () => (
  <main className="relative z-10">
    <section className="relative overflow-hidden bg-[var(--site-background)] px-6 py-20 lg:py-32">
      <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-10">
        <Skeleton className="h-8 w-24 rounded-full bg-[var(--site-surface)]/10" />
        <div className="relative w-full aspect-[4/5] sm:aspect-[16/9] lg:aspect-[16/7] overflow-hidden rounded-[2rem] bg-[var(--site-surface)]/5 border border-[var(--site-border)]">
          <div className="absolute inset-0 flex flex-col justify-end p-8 sm:p-12 lg:p-20 space-y-4">
            <Skeleton className="h-4 w-32 bg-[var(--site-surface)]/10" />
            <Skeleton className="h-12 w-2/3 sm:h-20 bg-[var(--site-surface)]/10" />
          </div>
        </div>
        <div className="w-full max-w-4xl space-y-3">
          <Skeleton className="h-5 w-full bg-[var(--site-surface)]/5" />
          <Skeleton className="h-5 w-5/6 bg-[var(--site-surface)]/5" />
          <Skeleton className="h-5 w-4/6 bg-[var(--site-surface)]/5" />
        </div>
      </div>
    </section>

    <section className="bg-[var(--site-background)] px-6 pb-24 pt-12">
      <div className="mx-auto flex max-w-5xl flex-col gap-10">
        <div className="flex flex-col gap-10 lg:flex-row">
          <div className="w-full space-y-8 lg:flex-1">
            <div className="space-y-4 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-6 sm:p-8">
              <Skeleton className="h-6 w-1/3" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
            </div>
            <div className="space-y-4 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-6 sm:p-8">
              <Skeleton className="h-6 w-1/3" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-4/6" />
              </div>
            </div>
          </div>
          <div className="w-full lg:flex-[1.1]">
            <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-6 sm:p-8">
              <Skeleton className="mb-6 h-8 w-1/2" />
              <div className="space-y-4">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="mt-8 h-12 w-full rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
);
