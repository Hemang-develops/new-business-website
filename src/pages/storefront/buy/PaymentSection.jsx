import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight } from "lucide-react";
import { getBrowserRegion, getCountries, getUserCountry, getUsdRates } from "../../../services/marketData";
import { formatAmountFromMajor } from "../../../services/pricing";
import { Input } from "../../../components/ui/input";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import { supabase } from "../../../supabase-client";
import { useSiteSettings } from "../../../context/SiteSettingsContext";
import { addNewsletterSubscription } from "../../../services/newsletter";

const isExternalLink = (link) => typeof link === "string" && /^(https?:|upi:|mailto:)/.test(link);
const RAZORPAY_CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const RAZORPAY_CANCELLED_MESSAGE = "Razorpay checkout cancelled.";

const fallbackCountryData = [
  { name: "India", code: "IN", currencies: ["INR"] },
  { name: "United States", code: "US", currencies: ["USD"] },
  { name: "Canada", code: "CA", currencies: ["CAD"] },
  { name: "United Kingdom", code: "GB", currencies: ["GBP"] },
];
const DEFAULT_PAYPAL_LINK = "https://www.paypal.com/paypalme/NehalPatel64";

export const PaymentHelpSection = ({ item }) => {
  const manualInstructions = item.manualInstructions || [];
  const [usdRates, setUsdRates] = useState(null);
  const usdAmount = item.checkoutOptions?.currencies?.usd?.unitAmount;
  const upiInstructionLabel = useMemo(() => {
    if (typeof usdAmount !== "number" || !usdRates?.INR) return null;
    const inrAmount = Math.max(1, Math.round((usdAmount / 100) * usdRates.INR));
    const formattedInr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(inrAmount);
    return `If you want to pay through Google Pay, email us and we will share the UPI ID (\u20B9${formattedInr} INR).`;
  }, [usdAmount, usdRates]);

  useEffect(() => {
    let isMounted = true;
    getUsdRates().then((rates) => {
      if (isMounted) setUsdRates(rates);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const backupLabel = item.manualSupport?.label || item.purchase?.label || item.ctaLabel || "Email for support";
  const displayedInstructions = manualInstructions.map((instruction) =>
    /UPI ID/i.test(instruction) && upiInstructionLabel ? upiInstructionLabel : instruction,
  );

  return (
    <section aria-labelledby="payment-help-heading" className="h-full space-y-5 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)] p-6 text-[var(--site-text)] shadow-lg sm:p-8">
      <div className="space-y-2">
        <h3 id="payment-help-heading" className="font-serif text-xl font-semibold text-[var(--site-brand-primary-light-text)]">
          Need help completing payment?
        </h3>
        <p className="text-sm leading-relaxed text-[var(--site-text-muted)]">
          {manualInstructions.length
            ? "If Stripe Checkout is unavailable, choose any alternate method below and we will confirm your order manually."
            : "Choose a payment option from ‘I’m ready to join’, or get in touch if you need a hand."}
        </p>
      </div>
      <ul className="space-y-3">
        {displayedInstructions.map((instruction, index) => (
          <li key={`${index}-${instruction}`} className="rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] px-4 py-3 text-sm leading-relaxed text-[var(--site-text-muted)]">
            {instruction}
          </li>
        ))}
      </ul>
      <a href="#contact" className="inline-flex items-center gap-2 rounded-lg bg-[var(--site-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--site-text)] transition hover:bg-[var(--site-surface)]">
        {backupLabel}
        <ArrowRight className="h-4 w-4" />
      </a>
    </section>
  );
};


const loadRazorpayCheckout = () =>
  new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Razorpay is only available in the browser."));
      return;
    }

    if (window.Razorpay) {
      resolve(window.Razorpay);
      return;
    }

    const existing = document.querySelector(`script[src="${RAZORPAY_CHECKOUT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.Razorpay), { once: true });
      existing.addEventListener("error", () => reject(new Error("Unable to load Razorpay checkout.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_CHECKOUT_URL;
    script.async = true;
    script.onload = () => resolve(window.Razorpay);
    script.onerror = () => reject(new Error("Unable to load Razorpay checkout."));
    document.body.appendChild(script);
  });

const PaymentSection = ({ item, onRazorpayOpen, onRazorpayDismiss }) => {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const { settings } = useSiteSettings();
  const brandName = settings?.brand?.fullTitle || "Nehal Patel";
  const checkoutOptions = item.checkoutOptions;
  const legalNotes = item.legalNotes || [];
  const backupLink = '#contact';
  const backupLabel =
    item.manualSupport?.label || item.purchase?.label || item.ctaLabel || "Email for support";
  const paypalLink = item.paypalLink || import.meta.env.VITE_PAYPAL_ME_LINK || DEFAULT_PAYPAL_LINK;
  const upiLink = item.upiLink || import.meta.env.VITE_UPI_PAY_LINK || "";

  // Single plan: full price only
  const packageOptions = useMemo(() => {
    if (!checkoutOptions?.currencies) return [];
    return [{
      id: "pay-nehal-patel",
      label: "Pay Nehal Patel",
      mode: "payment",
      currencies: checkoutOptions.currencies,
      defaultCurrency: checkoutOptions.defaultCurrency || "usd",
    }];
  }, [checkoutOptions]);
  const [usdRates, setUsdRates] = useState(null);
  const [selectedPackageId, setSelectedPackageId] = useState(() => packageOptions[0]?.id || "");
  const selectedPackage = useMemo(
    () => packageOptions.find((entry) => entry.id === selectedPackageId) || packageOptions[0] || null,
    [packageOptions, selectedPackageId],
  );
  const currencyKeys = useMemo(() => {
    if (!selectedPackage?.currencies) {
      return [];
    }
    return Object.keys(selectedPackage.currencies);
  }, [selectedPackage]);

  const hasCheckout = packageOptions.length > 0 && currencyKeys.length > 0;
  const browserRegion = useMemo(() => getBrowserRegion(), []);
  const initialCountry = fallbackCountryData.find((entry) => entry.code === browserRegion);
  const [country, setCountry] = useState(initialCountry?.name || "");
  const [detectedCountryCode, setDetectedCountryCode] = useState(browserRegion);
  const [selectedCountryCurrencyCode, setSelectedCountryCurrencyCode] = useState(initialCountry?.currencies?.[0] || "");
  const [isCountryLoading, setIsCountryLoading] = useState(true);
  const [isRatesLoading, setIsRatesLoading] = useState(true);
  const preferredCurrencyByCountry = useMemo(() => {
    const normalized = selectedCountryCurrencyCode.toLowerCase();
    return currencyKeys.includes(normalized) ? normalized : currencyKeys.includes("usd") ? "usd" : "";
  }, [currencyKeys, selectedCountryCurrencyCode]);
  const canShowUpiOption = detectedCountryCode === "IN" || selectedCountryCurrencyCode === "INR";

  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    if (!hasCheckout) {
      return "";
    }
    if (preferredCurrencyByCountry && currencyKeys.includes(preferredCurrencyByCountry)) {
      return preferredCurrencyByCountry;
    }
    if (selectedPackage?.defaultCurrency && currencyKeys.includes(selectedPackage.defaultCurrency)) {
      return selectedPackage.defaultCurrency;
    }
    return currencyKeys[0];
  });

  useEffect(() => {
    let isMounted = true;
    const loadCountries = async () => {
      const [parsed, userCountry] = await Promise.all([getCountries(), getUserCountry()]);
      if (!isMounted) return;
      const countries = parsed?.length ? parsed : fallbackCountryData;
      const countryCode = userCountry?.countryCode || browserRegion;
      const detected = countries.find((entry) => entry.code === countryCode);
      setDetectedCountryCode(countryCode);
      setCountry(detected?.name || userCountry?.countryName || countryCode);
      setSelectedCountryCurrencyCode(detected?.currencies?.[0]?.toUpperCase() || "");
      setIsCountryLoading(false);
    };
    loadCountries();
    return () => {
      isMounted = false;
    };
  }, [browserRegion]);

  useEffect(() => {
    if (!packageOptions.length) {
      setSelectedPackageId("");
      return;
    }
    if (!packageOptions.some((entry) => entry.id === selectedPackageId)) {
      setSelectedPackageId(packageOptions[0].id);
    }
  }, [packageOptions, selectedPackageId]);

  useEffect(() => {
    if (!hasCheckout) {
      setSelectedCurrency("");
      return;
    }
    const preferred =
      (preferredCurrencyByCountry && currencyKeys.includes(preferredCurrencyByCountry)
        ? preferredCurrencyByCountry
        : selectedPackage?.defaultCurrency && currencyKeys.includes(selectedPackage.defaultCurrency)
          ? selectedPackage.defaultCurrency
          : currencyKeys[0]) || "";
    setSelectedCurrency(preferred);
  }, [hasCheckout, currencyKeys, preferredCurrencyByCountry, selectedPackage]);

  useEffect(() => {
    let isMounted = true;
    const loadRates = async () => {
      const rates = await getUsdRates();
      if (isMounted) {
        if (rates) setUsdRates(rates);
        setIsRatesLoading(false);
      }
    };
    loadRates();
    return () => {
      isMounted = false;
    };
  }, []);

  const currencyConfig = hasCheckout && selectedCurrency ? selectedPackage?.currencies?.[selectedCurrency] : null;
  const referenceUsdAmount = useMemo(() => {
    const unitAmount = selectedPackage?.currencies?.usd?.unitAmount;
    if (typeof unitAmount !== "number") {
      return null;
    }
    return unitAmount / 100;
  }, [selectedPackage]);
  const countryRate = usdRates?.[selectedCountryCurrencyCode] || null;
  const isLocalCurrencyReady = !isCountryLoading && !isRatesLoading && Boolean(selectedCountryCurrencyCode) &&
    (selectedCountryCurrencyCode === "USD" || Boolean(countryRate));
  const previewCurrencyCode =
    selectedCountryCurrencyCode !== "USD" && countryRate ? selectedCountryCurrencyCode : "USD";
  const packagePricePreviews = useMemo(
    () =>
      packageOptions.reduce((acc, option) => {
        const usdUnitAmount = option?.currencies?.usd?.unitAmount;
        if (typeof usdUnitAmount !== "number") {
          acc[option.id] = { totalLabel: option.label, totalMajor: null, currencyCode: previewCurrencyCode };
          return acc;
        }
        const rawTotalMajor =
          previewCurrencyCode === "USD" ? usdUnitAmount / 100 : (usdUnitAmount / 100) * (countryRate || 1);
        acc[option.id] = {
          totalLabel: formatAmountFromMajor(rawTotalMajor, previewCurrencyCode),
          totalMajor: rawTotalMajor,
          currencyCode: previewCurrencyCode,
        };
        return acc;
      }, {}),
    [countryRate, packageOptions, previewCurrencyCode],
  );
  const presentmentCurrency = selectedCountryCurrencyCode.toLowerCase();
  const presentmentUnitAmount = useMemo(() => {
    if (referenceUsdAmount == null) return null;
    const rawTotal =
      presentmentCurrency === "usd" ? referenceUsdAmount : countryRate ? referenceUsdAmount * countryRate : null;
    return rawTotal == null ? null : Math.max(1, Math.round(rawTotal * 100));
  }, [countryRate, presentmentCurrency, referenceUsdAmount]);
  const amountDueLabel = useMemo(() => {
    const preview = selectedPackage?.id ? packagePricePreviews[selectedPackage.id] : null;
    if (preview?.totalLabel) return preview.totalLabel;
    if (!currencyConfig?.amount) return item.price?.usd ? `$${item.price.usd} USD` : "Choose your checkout method";
    return String(currencyConfig.amount).trim();
  }, [currencyConfig?.amount, item.price?.usd, packagePricePreviews, selectedPackage?.id]);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("stripe");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const termsDialogRef = useRef(null);
  const [acceptedLegalNotes, setAcceptedLegalNotes] = useState(() => legalNotes.map(() => false));
  const requiresLegalConsent = legalNotes.length > 0;
  const hasAcceptedAllLegalNotes = useMemo(
    () =>
      !requiresLegalConsent ||
      (acceptedLegalNotes.length === legalNotes.length && acceptedLegalNotes.every(Boolean)),
    [acceptedLegalNotes, legalNotes.length, requiresLegalConsent],
  );
  const isConsentPending = requiresLegalConsent && !hasAcceptedAllLegalNotes;
  const isNameMissing = !firstName.trim() || !lastName.trim();
  const isEmailMissing = !email.trim();
  const isActionBlockedByForm = isNameMissing || isEmailMissing || isConsentPending;
  const isActionBlocked = hasCheckout && (isActionBlockedByForm || !isLocalCurrencyReady);
  const successPath = `/buy/${item.id}/success?session_id={CHECKOUT_SESSION_ID}`;
  const cancelPath = `/buy/${item.id}/cancel`;
  // ponytail: set VITE_STRIPE_ONLY=true to hide Razorpay+UPI once Stripe handles them natively
  const stripeOnly = import.meta.env.VITE_STRIPE_ONLY === "true";
  const canUseRazorpay = !stripeOnly && hasCheckout && typeof presentmentUnitAmount === "number";
  const razorpayCurrency = presentmentCurrency.toUpperCase();

  useEffect(() => {
    setAcceptedLegalNotes(legalNotes.map(() => false));
  }, [legalNotes]);

  useEffect(() => {
    setNewsletterOptIn(false);
  }, [item.id]);

  useEffect(() => {
    const dialog = termsDialogRef.current;
    if (!dialog) return;
    if (isTermsOpen && !dialog.open) dialog.showModal();
    if (!isTermsOpen && dialog.open) dialog.close();
  }, [isTermsOpen]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return;
    }
    if (user.name) {
      const fullName = String(user.name).trim();
      const [prefillFirstName, ...restNames] = fullName.split(/\s+/);
      const prefillLastName = restNames.join(" ");

      if (prefillFirstName) {
        setFirstName((previous) => (previous.trim() ? previous : prefillFirstName));
      }
      if (prefillLastName) {
        setLastName((previous) => (previous.trim() ? previous : prefillLastName));
      }
    }
    if (user.email) {
      setEmail((previous) => (previous.trim() ? previous : user.email));
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!canShowUpiOption && paymentMethod === "upi") {
      setPaymentMethod("stripe");
    }
    if (!canUseRazorpay && paymentMethod === "razorpay") {
      setPaymentMethod("stripe");
    }
  }, [canShowUpiOption, canUseRazorpay, paymentMethod]);



  const apiBase = useMemo(() => {
    const base = import.meta.env.VITE_API_BASE_URL;
    if (!base) {
      return "";
    }
    return base.replace(/\/$/, "");
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!hasCheckout) {
      return;
    }

    if (!email?.trim()) {
      const message = "Enter your email so Stripe can send the receipt and download links.";
      setError(message);
      toast.error(message);
      return;
    }
    if (!firstName?.trim() || !lastName?.trim()) {
      const message = "Enter your first and last name to continue.";
      setError(message);
      toast.error(message);
      return;
    }

    if (!selectedCurrency) {
      const message = "Choose your checkout method to continue.";
      setError(message);
      toast.error(message);
      return;
    }
    if (!isLocalCurrencyReady) {
      const message = "We couldn't confirm your local currency yet. Please refresh and try again.";
      setError(message);
      toast.error(message);
      return;
    }
    if (isConsentPending) {
      const message = "Please confirm your age and accept the required terms and consent notes to continue.";
      setError(message);
      toast.error(message);
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      if (newsletterOptIn && item.checkoutNewsletterLabel) {
        try {
          await addNewsletterSubscription({
            email,
            source: "checkout_opt_in",
            userId: user?.id || null,
            metadata: { productId: item.id, consentedAt: new Date().toISOString() },
          });
        } catch (subscriptionError) {
          console.error("Unable to save checkout newsletter opt-in:", subscriptionError);
          toast.error("Your payment can continue, but we couldn’t save your email subscription. Please try again later.");
        }
      }

      if (paymentMethod === "paypal") {
        if (!paypalLink) {
          throw new Error("PayPal is not configured yet. Please use Stripe or contact support.");
        }
        toast.info("Redirecting you to PayPal to complete your order.", "Redirecting");
        window.location.href = paypalLink;
        return;
      }
      if (paymentMethod === "upi") {
        if (upiLink) {
          toast.info("Opening your UPI payment flow.", "Redirecting");
          window.location.href = upiLink;
          return;
        }
        if (backupLink) {
          toast.info("Sending you to the alternate support payment flow.", "Redirecting");
          window.location.href = backupLink;
          return;
        }
        throw new Error("UPI is manual right now. Contact support for UPI details. Please use Stripe or PayPal to pay");
      }
      if (paymentMethod === "razorpay") {
        if (!canUseRazorpay) {
          throw new Error("Razorpay is unavailable for the selected checkout amount.");
        }

        const Razorpay = await loadRazorpayCheckout();
        if (!Razorpay) {
          throw new Error("Razorpay checkout is unavailable right now.");
        }

        const { data: orderData, error: orderError } = await supabase.functions.invoke("razorpay-create-order", {
          body: {
            productId: item.id,
            packageId: selectedPackage?.id || null,
            packageLabel: selectedPackage?.label || item.title,
            amount: presentmentUnitAmount,
            currency: razorpayCurrency,
            email: email.trim(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
            country,
            successPath,
            cancelPath,
          },
        });

        if (orderError) {
          throw new Error(orderError.message || "Unable to create Razorpay order.");
        }

        let paymentVerified = false;
        const paymentCompleted = await new Promise((resolve, reject) => {
          const orderId = orderData?.order_id || orderData?.orderId;
          const razorpay = new Razorpay({
            key: orderData?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
            amount: orderData?.amount,
            currency: orderData?.currency || razorpayCurrency,
            name: brandName,
            description: item.title,
            order_id: orderId,
            prefill: {
              name: `${firstName.trim()} ${lastName.trim()}`.trim(),
              email: email.trim(),
            },
            notes: {
              productId: item.id,
              packageId: selectedPackage?.id || "",
              packageLabel: selectedPackage?.label || item.title,
            },
            theme: {
              color: getComputedStyle(document.documentElement).getPropertyValue("--site-brand-primary").trim(),
            },
            modal: {
              ondismiss: () => {
                const message = "Razorpay checkout was cancelled.";
                setError(message);
                toast.info(message);
                if (!paymentVerified) onRazorpayDismiss?.();
                resolve(false);
              },
            },
            handler: async (response) => {
              try {
                const { data: verifyData, error: verifyError } = await supabase.functions.invoke("razorpay-verify-payment", {
                  body: {
                    productId: item.id,
                    orderId,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    razorpayOrderId: response.razorpay_order_id,
                    paymentId: response.razorpay_payment_id,
                    signature: response.razorpay_signature,
                    successPath,
                    cancelPath,
                    email: email.trim(),
                    userId: user?.id || null,
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
                    packageId: selectedPackage?.id || null,
                  },
                });

                if (verifyError) {
                  const errorResponse = verifyError.context instanceof Response
                    ? verifyError.context.clone()
                    : null;
                  const errorPayload = await errorResponse?.json().catch(() => null);
                  const message = errorPayload?.error || verifyError.message || "Unable to verify Razorpay payment.";
                  throw new Error(errorPayload?.requestId ? `${message} (Reference: ${errorPayload.requestId})` : message);
                }

                if (verifyData?.status !== "success") {
                  throw new Error(verifyData?.error || "Razorpay payment verification failed.");
                }

                paymentVerified = true;
                const accessUrl = verifyData?.courseAccess?.accessUrl;
                if (accessUrl) {
                  // For courses, redirect directly to course access
                  window.location.href = accessUrl;
                } else {
                  // For regular products, redirect to success page with actual payment ID
                  const paymentId = response?.razorpay_payment_id || orderId || "verified";
                  const resolvedSuccessUrl = `/buy/${item.id}/success?payment_id=${encodeURIComponent(paymentId)}&provider=razorpay`;
                  window.location.href = accessUrl
                    ? `${resolvedSuccessUrl}&courseAccess=${encodeURIComponent(accessUrl)}`
                    : resolvedSuccessUrl;
                }
                resolve(true);
              } catch (verificationError) {
                reject(verificationError);
              }
            },
          });

          razorpay.on("payment.failed", (response) => {
            const description = response?.error?.description || response?.error?.reason;
            reject(new Error(description || "Razorpay payment failed. Please try again or use another payment method."));
          });

          onRazorpayOpen?.();
          razorpay.open();
        });
        if (!paymentCompleted) {
          return;
        }
        return;
      }

      const { data, error: functionError } = await supabase.functions.invoke("stripe-endpoint", {
        body: {
          productId: item.id,
          packageId: selectedPackage?.id || null,
          packageLabel: selectedPackage?.label || item.title,
          currency: selectedCurrency,
          mode: selectedPackage?.mode || "payment",
          presentmentCurrency,
          presentmentUnitAmount,
          baseCurrency: "usd",
          baseUnitAmount: selectedPackage?.currencies?.usd?.unitAmount || null,
          fxRate: countryRate || null,
          fxSource: "open.er-api",
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
          email: email.trim() || user?.email?.trim() || "",
          userId: user?.id || null,
          country,
          returnUrl: window.location.href,
          cancelPath,
          successPath,
        },
      });

      if (functionError) {
        throw new Error(
          functionError.message ||
          "Unable to start checkout right now. Try again or email us for a manual invoice.",
        );
      }

      if (data?.url) {
        console.log("[PaymentSection] Stripe checkout created - email:", email.trim(), 'product:', item.id, 'session:', data?.session_id);
        toast.info("Redirecting you to secure Stripe checkout.", "Redirecting");

        // Store session info in sessionStorage for later retrieval (persists through redirect)
        if (data?.session_id) {
          const normalizedEmail = email.trim().toLowerCase();
          sessionStorage.setItem("stripe_session_id", data.session_id);
          sessionStorage.setItem("product_id", item.id);
          sessionStorage.setItem("customer_email", normalizedEmail);
          if (user?.id) {
            sessionStorage.setItem("customer_user_id", user.id);
          } else {
            sessionStorage.removeItem("customer_user_id");
          }
          console.log("[PaymentSection] Stored in sessionStorage - email:", normalizedEmail);
        }

        window.location.href = data.url;
        return;
      }

      throw new Error("Stripe did not return a checkout link. Email us and we will send it manually.");
    } catch (err) {
      const message =
        err?.message && typeof err.message === "string"
          ? err.message
          : "Unexpected error while launching checkout. Please email us and I'll help manually.";

      if (message === RAZORPAY_CANCELLED_MESSAGE) {
        return;
      }

      if (err?.name === "TypeError") {
        const nextMessage = `${message} If this keeps happening, use the manual payment instructions below while we restore the secure checkout link.`;
        setError(nextMessage);
        toast.error(nextMessage);
      } else {
        setError(message);
        toast.error(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSubmitButtonText = () => {
    if (!isLocalCurrencyReady) return "Finding your local currency...";
    if (isSubmitting) {
      if (paymentMethod === "paypal") return "Redirecting to PayPal...";
      if (paymentMethod === "upi") return "Opening UPI...";
      if (paymentMethod === "razorpay") return "Opening Razorpay...";
      return "Redirecting to Stripe...";
    }
    if (amountDueLabel === "Choose your checkout method") return "Continue to payment";
    return `Pay - ${amountDueLabel}`;
  };

  return (
    <section className="space-y-8 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-8 text-[var(--site-text-muted)] shadow-2xl backdrop-blur">
      <div className="space-y-6">
        <h3 className="text-xl font-semibold text-[var(--site-text)]">Checkout</h3>
        {hasCheckout ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col space-y-2 text-sm text-[var(--site-text-muted)] sm:flex-1">
                <span className="font-semibold text-[var(--site-text)]">First name</span>
                <Input
                  type="text"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="First name"
                  className="border-[var(--site-border)] bg-[var(--site-background)]/40 placeholder:text-[var(--site-text-muted)] focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-[var(--site-brand-primary)]/30"
                />
              </label>
              <label className="flex flex-col space-y-2 text-sm text-[var(--site-text-muted)] sm:flex-1">
                <span className="font-semibold text-[var(--site-text)]">Last name</span>
                <Input
                  type="text"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Last name"
                  className="border-[var(--site-border)] bg-[var(--site-background)]/40 placeholder:text-[var(--site-text-muted)] focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-[var(--site-brand-primary)]/30"
                />
              </label>
              <label className="flex flex-col space-y-2 text-sm text-[var(--site-text-muted)] sm:col-span-2">
                <span className="font-semibold text-[var(--site-text)]">Email</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  className="border-[var(--site-border)] bg-[var(--site-background)]/40 placeholder:text-[var(--site-text-muted)] focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-[var(--site-brand-primary)]/30"
                />
              </label>
            </div>

            <label className="flex flex-col space-y-2 text-sm text-[var(--site-text-muted)]">
              <span className="font-semibold text-[var(--site-text)]">Payment method</span>
              <div className={`grid grid-cols-1 gap-3 ${canUseRazorpay ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("stripe")}
                  className={`min-h-[5.25rem] w-full rounded-xl border px-4 py-3 text-left transition ${paymentMethod === "stripe"
                    ? "border-[var(--site-brand-primary)] bg-[var(--site-brand-primary)]/20 text-[var(--site-brand-primary-text)]"
                    : "border-[var(--site-border)] bg-[var(--site-background)]/25 text-[var(--site-text-muted)] hover:border-[var(--site-brand-primary)]/60 hover:text-[var(--site-text)]"
                    }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.12em]">Stripe</p>
                  <p className="mt-1 text-xs leading-snug text-[var(--site-text-muted)]">Cards, wallets, regional methods</p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("paypal")}
                  className={`min-h-[5.25rem] w-full rounded-xl border px-4 py-3 text-left transition ${paymentMethod === "paypal"
                    ? "border-[var(--site-brand-primary)] bg-[var(--site-brand-primary)]/20 text-[var(--site-brand-primary-text)]"
                    : "border-[var(--site-border)] bg-[var(--site-background)]/25 text-[var(--site-text-muted)] hover:border-[var(--site-brand-primary)]/60 hover:text-[var(--site-text)]"
                    }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.12em]">PayPal</p>
                  <p className="mt-1 text-xs leading-snug text-[var(--site-text-muted)]">Pay via your PayPal account</p>
                </button>
                {canUseRazorpay ? (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("razorpay")}
                      className={`min-h-[5.25rem] w-full rounded-xl border px-4 py-3 text-left transition ${paymentMethod === "razorpay"
                      ? "border-[var(--site-brand-primary)] bg-[var(--site-brand-primary)]/20 text-[var(--site-brand-primary-text)]"
                      : "border-[var(--site-border)] bg-[var(--site-background)]/25 text-[var(--site-text-muted)] hover:border-[var(--site-brand-primary)]/60 hover:text-[var(--site-text)]"
                      }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.12em]">Razorpay</p>
                    <p className="mt-1 text-xs leading-snug text-[var(--site-text-muted)]">Cards, UPI, netbanking in INR</p>
                  </button>
                ) : null}
              </div>
            </label>



            {error && <p className="text-sm font-medium text-[var(--site-brand-accent-text)]">{error}</p>}


            {legalNotes.length ? (
              <p className="text-sm leading-relaxed text-[var(--site-text-muted)]">
                Upon purchase, you’ll receive your access code and{" "}
                {item.ctaType === "booking" ? (
                  <>the meeting link for <strong>{item.title}</strong>.</>
                ) : (
                  <>a direct link to enter the course, <strong>{item.title}</strong>.</>
                )}{" "}
                They’ll be sent to your email and shown on the confirmation page.
              </p>
            ) : null}

            <div className="space-y-3 rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/10 p-6 text-xs leading-relaxed text-[var(--site-text-muted)]">
              <p>
                All sales are final. By purchasing, you certify you are at least 18 years of age and agree that you, the client, are fully responsible for your actions using materials provided in any course or product produced by Nehal Patel. There are no refunds.
              </p>
              <button type="button" onClick={() => setIsTermsOpen(true)} className="inline-flex font-semibold text-[var(--site-brand-primary-text)] underline underline-offset-2 hover:text-[var(--site-brand-accent-text)]">
                Read the full Terms &amp; Conditions
              </button>
              {item.checkoutNewsletterLabel ? (
                <label className="flex cursor-pointer items-start gap-3 text-[var(--site-text-muted)]">
                  <input
                    type="checkbox"
                    checked={newsletterOptIn}
                    onChange={(event) => setNewsletterOptIn(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--site-border)] bg-[var(--site-background)]/30 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]/70 hover:cursor-pointer"
                  />
                  <span>{item.checkoutNewsletterLabel}</span>
                </label>
              ) : null}
              {legalNotes.map((note, index) => (
                <label key={note} className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(acceptedLegalNotes[index])}
                    onChange={(event) =>
                      setAcceptedLegalNotes((previous) =>
                        previous.map((value, currentIndex) =>
                          currentIndex === index ? event.target.checked : value,
                        ),
                      )
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--site-border)] bg-[var(--site-background)]/30 text-[var(--site-brand-primary-text)] focus:ring-[var(--site-brand-primary)]/70 hover:cursor-pointer"
                  />
                  <span>{note}</span>
                </label>
              ))}
            </div>
            <button
              type="submit"
              disabled={isSubmitting || isActionBlocked}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-6 py-3 text-sm font-semibold text-[var(--site-on-primary)] shadow-lg transition hover:-translate-y-0.5 hover:bg-[var(--site-brand-primary)] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:-translate-y-0 disabled:hover:bg-[var(--site-brand-primary)] disabled:shadow-lg"
            >
              {getSubmitButtonText()}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="space-y-4 text-sm leading-relaxed text-[var(--site-text-muted)]">
            <p>
              {item.checkoutFallbackMessage ||
                "Stripe checkout links for this offering are being finalised. Email me and you'll receive a private payment link or alternate option within minutes."}
            </p>
            {backupLink && (
              <a
                href={backupLink}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-5 py-2 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
              >
                {backupLabel}
                <ArrowRight className="h-4 w-4" />
              </a>
            )}
          </div>
        )}
      </div>
      {typeof document !== "undefined" && createPortal(<dialog
        ref={termsDialogRef}
        onClose={() => setIsTermsOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) setIsTermsOpen(false); }}
        aria-label="Terms and Conditions"
        className="storefront-theme m-auto h-[min(85dvh,52rem)] w-[min(94vw,56rem)] max-w-none overflow-hidden rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)] p-3 text-[var(--site-text)] shadow-2xl backdrop:bg-[var(--site-text)]/65 sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="font-serif text-xl font-semibold text-[var(--site-brand-primary-light-text)]">Terms &amp; Conditions</h2>
          <button type="button" onClick={() => setIsTermsOpen(false)} aria-label="Close terms" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--site-border)] text-xl text-[var(--site-text-muted)] transition hover:bg-[var(--site-background)] hover:text-[var(--site-text)]">×</button>
        </div>
        <iframe title="Full Terms & Conditions" src="/terms-of-service?embedded=1" className="h-[calc(100%-3.25rem)] w-full rounded-xl border-0 bg-[var(--site-background)]" />
      </dialog>, document.body)}
    </section>
  );
};

export default PaymentSection;
