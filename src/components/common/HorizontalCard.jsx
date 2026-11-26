import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getBrowserRegion, getCountries, getUserCountry, getUsdRates } from "../../services/marketData";
import { parseUsdAmount, roundUpAestheticAmount } from "../../services/pricing";
import ProductRibbon from "../storefront/ProductRibbon";

const richTextToPlainText = (value) => {
  const html = String(value || "").trim();
  if (!html) {
    return "";
  }

  const withSpacing = html
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ");

  if (typeof document !== "undefined") {
    const element = document.createElement("div");
    element.innerHTML = withSpacing;
    return (element.textContent || element.innerText || "").replace(/\s+/g, " ").trim();
  }

  return withSpacing.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
};

function HorizontalCard({
  image,
  imageAlt = "card-image",
  title,
  subtitle,
  description,
  price,
  priceLabel,
  regularPriceLabel,
  saleRibbonLabel,
  currency = "$",
  alternativeCurrency = "INR",
  alternativePrice,
  buttonText = "Book here",
  buttonLink = "#",
  maxDescriptionLength = 120,
  clickableCard = false,
  isFree = false,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasImageError, setHasImageError] = useState(false);
  const [localCurrency, setLocalCurrency] = useState("USD");
  const [usdRates, setUsdRates] = useState(null);
  const navigate = useNavigate();
  const plainDescription = useMemo(() => richTextToPlainText(description), [description]);

  const shouldTruncate = plainDescription && plainDescription.length > maxDescriptionLength;
  const toggleExpanded = () => setIsExpanded(!isExpanded);
  const isExternalLink =
    buttonLink.startsWith("http") || buttonLink.startsWith("mailto:");
  const isAnchorLink = buttonLink.startsWith("#");
  const isInternalRoute = !isAnchorLink && !isExternalLink && buttonLink.startsWith("/");
  const shouldShowImage = Boolean(image) && !hasImageError;
  const canClickCard = clickableCard && Boolean(buttonLink);

  const handleAnchorClick = (event) => {
    if (isAnchorLink) {
      event.preventDefault();
      const target = document.querySelector(buttonLink);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  const triggerCardNavigation = () => {
    if (isInternalRoute) {
      navigate(buttonLink);
      return;
    }
    if (isAnchorLink) {
      const target = document.querySelector(buttonLink);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    if (isExternalLink) {
      window.open(buttonLink, "_blank", "noopener,noreferrer");
    }
  };

  const handleCardClick = (event) => {
    if (!canClickCard) {
      return;
    }
    const interactiveTarget = event.target.closest("a,button,input,textarea,select,[role='button'],[role='link']");
    if (interactiveTarget && interactiveTarget !== event.currentTarget) {
      return;
    }
    triggerCardNavigation();
  };

  const handleCardKeyDown = (event) => {
    if (!canClickCard) {
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    triggerCardNavigation();
  };

  useEffect(() => {
    let isMounted = true;
    const loadLocaleCurrency = async () => {
      const [browserCountry, countries] = await Promise.all([getUserCountry(), getCountries()]);
      const browserRegion = browserCountry?.countryCode || getBrowserRegion();
      if (!browserRegion) {
        return;
      }
      if (!isMounted || !countries?.length) {
        return;
      }
      const detected = countries.find((entry) => entry.code === browserRegion);
      const currencyCode = detected?.currencies?.[0];
      if (currencyCode) {
        setLocalCurrency(currencyCode);
      }
    };
    loadLocaleCurrency();
    return () => {
      isMounted = false;
    };
  }, []);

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

  const normalizedPrice = useMemo(() => {
    if (price == null) {
      return null;
    }
    return parseUsdAmount(price);
  }, [price]);
  const normalizedPriceLabel = useMemo(() => {
    if (!priceLabel) {
      return "";
    }
    const compact = String(priceLabel).replace(/[^0-9.]/g, "");
    if (!compact) {
      return String(priceLabel);
    }
    const numeric = Number(compact);
    if (Number.isFinite(numeric) && numeric === 0) {
      return "";
    }
    return String(priceLabel);
  }, [priceLabel]);

  const localizedPriceLabel = useMemo(() => {
    if (normalizedPrice == null) {
      return "";
    }
    // Cards currently use USD as base price source.
    const isUsdBase = currency === "$" || currency?.toUpperCase?.() === "USD";
    if (!isUsdBase) {
      return `${currency} ${normalizedPrice}`;
    }
    const rate = localCurrency === "USD" ? 1 : usdRates?.[localCurrency];
    if (!rate) {
      const roundedUsd = roundUpAestheticAmount(normalizedPrice, "USD");
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }).format(roundedUsd);
    }
    const converted = normalizedPrice * rate;
    const roundedConverted = roundUpAestheticAmount(converted, localCurrency);
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: localCurrency,
      maximumFractionDigits: 2,
    }).format(roundedConverted);
  }, [currency, localCurrency, normalizedPrice, usdRates]);

  const isCardFree = isFree || priceLabel?.toLowerCase?.() === "free" || priceLabel === "Free";

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 shadow-xl shadow-lg backdrop-blur transition-all duration-300 ease-in-out md:flex-row ${
        canClickCard ? "cursor-pointer hover:-translate-y-1 hover:border-[var(--site-brand-primary)] hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-[var(--site-brand-primary)]" : ""
      }`}
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      role={canClickCard ? "link" : undefined}
      tabIndex={canClickCard ? 0 : undefined}
    >
      <ProductRibbon label={saleRibbonLabel || (isCardFree ? "FREE" : "")} />
      <div className="h-48 w-full shrink-0 md:h-auto md:w-2/5">
        <div className="relative h-full w-full overflow-hidden">
          {isCardFree && (
            <div className="absolute top-3 left-3 z-10 flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              <span>Free</span>
            </div>
          )}
          {shouldShowImage ? (
            <img
              src={image}
              alt={imageAlt}
              className="h-full w-full object-cover object-center"
              loading="lazy"
              onError={() => setHasImageError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--site-brand-primary)] to-[var(--site-brand-primary)] text-xs font-semibold uppercase tracking-[0.2em] text-[var(--site-text)]">
              No image
            </div>
          )}
        </div>
      </div>

      <div className="flex min-h-[200px] flex-1 flex-col justify-between p-6">
        <div className="flex-1">
          <h3 className="mb-2 text-lg font-bold leading-tight text-[var(--site-text)] md:text-xl">{title}</h3>

          {subtitle && (
            <p className="mb-2 text-xs font-semibold text-[var(--site-text)] md:mb-3 md:text-sm">{subtitle}</p>
          )}

          {plainDescription && (
            <div className="mb-3 md:mb-4">
              <div className={`${shouldTruncate && isExpanded ? "max-h-32 overflow-y-auto pr-2" : shouldTruncate ? "max-h-[4.5rem] overflow-hidden" : "min-h-[3.75rem]"}`}>
                <p className="text-xs font-medium leading-relaxed text-[var(--site-text-muted)] md:text-sm">{plainDescription}</p>
              </div>

              {shouldTruncate && (
                <button
                  onClick={toggleExpanded}
                  aria-expanded={isExpanded}
                  className="mt-2 flex items-center gap-1 text-xs font-medium text-[var(--site-brand-primary-text)] transition-colors hover:text-[var(--site-brand-accent-text)] md:text-sm"
                >
                  {isExpanded ? (
                    <>
                      Show less <ChevronUp className="h-3 w-3 md:h-4 md:w-4" />
                    </>
                  ) : (
                    <>
                      Show more <ChevronDown className="h-3 w-3 md:h-4 md:w-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}

        </div>

        <div className="mt-auto flex items-center justify-between">
          {((normalizedPriceLabel && normalizedPriceLabel.trim()) || (typeof normalizedPrice === "number" && normalizedPrice > 0) || regularPriceLabel) && (
            <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-[var(--site-text)] md:text-lg">
              {regularPriceLabel ? <><span className="text-sm font-normal text-[var(--site-text-muted)] line-through">{regularPriceLabel}</span><span aria-hidden="true" className="text-[var(--site-text-muted)]">→</span></> : null}
              {normalizedPriceLabel ? (
                <span>{normalizedPriceLabel}</span>
              ) : (
                <span>{localizedPriceLabel || `${currency} ${price}`}</span>
              )}
            </div>
          )}
          {buttonLink && (
            <>
              {isInternalRoute ? (
                <Link to={buttonLink} className="inline-block">
                  <button className="flex items-center gap-2 border-none bg-transparent text-sm font-medium text-[var(--site-brand-primary-text)] transition-colors hover:text-[var(--site-brand-accent-text)] md:text-base">
                    {buttonText}
                    <ArrowRight className="h-3 w-3 md:h-4 md:w-4" />
                  </button>
                </Link>
              ) : (
                <a
                  href={buttonLink}
                  onClick={handleAnchorClick}
                  target={isExternalLink ? "_blank" : undefined}
                  rel={isExternalLink ? "noopener noreferrer" : undefined}
                  className="inline-block"
                >
                  <button className="flex items-center gap-2 border-none bg-transparent text-sm font-medium text-[var(--site-brand-primary-text)] transition-colors hover:text-[var(--site-brand-accent-text)] md:text-base">
                    {buttonText}
                    <ArrowRight className="h-3 w-3 md:h-4 md:w-4" />
                  </button>
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default HorizontalCard;
