import { useState } from "react";
import { useToast } from "@/context/ToastContext";
import { submitCustomerReview } from "@/services/customerReviews";

const MAX_REVIEW_LENGTH = 2000;

const CustomerReviewForm = ({ offeringId }) => {
  const toast = useToast();
  const [orderNumber, setOrderNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");
    const cleanOrderNumber = orderNumber.trim();
    const cleanReview = review.trim();

    if (!cleanOrderNumber || !rating || !cleanReview) {
      setError("Add your order number, choose a rating, and write your review.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitCustomerReview({
        offering_id: offeringId,
        order_number: cleanOrderNumber,
        customer_name: customerName.trim() || null,
        rating,
        review: cleanReview,
      });
      setSubmitted(true);
      toast.success("Your review was submitted.");
    } catch (submitError) {
      setError(
        submitError?.code === "23505"
          ? "This order number has already been used for a review of this offering."
          : "We couldn’t submit your review. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="customer-review-heading" className="mx-auto max-w-3xl">
      <h2 id="customer-review-heading" className="font-serif text-3xl font-semibold text-[var(--site-brand-primary-light-text)] sm:text-4xl">
        Reviews
      </h2>

      {submitted ? (
        <div role="status" className="mt-6 rounded-2xl border border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 p-6 text-sm leading-relaxed text-[var(--site-brand-primary-light-text)]">
          Thank you for sharing your experience. We’ll check that the review relates to a purchase before publishing it.
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)] p-5 shadow-sm sm:p-8">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-[var(--site-brand-primary-light-text)]">Leave an honest review</h3>
          </div>

          <label className="block space-y-2 text-sm font-medium text-[var(--site-text-muted)]" htmlFor="review-order-number">
            <span className="uppercase tracking-[0.14em]">Order number</span>
            <input
              id="review-order-number"
              name="orderNumber"
              autoComplete="off"
              maxLength={100}
              value={orderNumber}
              onChange={(event) => setOrderNumber(event.target.value)}
              placeholder="Enter your order number"
              className="min-h-12 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] px-4 text-[var(--site-text)] placeholder:text-[var(--site-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)]"
              aria-invalid={Boolean(error && !orderNumber.trim())}
              aria-describedby={error ? "customer-review-error" : undefined}
            />
          </label>

          <label className="block space-y-2 text-sm font-medium text-[var(--site-text-muted)]" htmlFor="review-customer-name">
            <span className="uppercase tracking-[0.14em]">Your name <span className="normal-case tracking-normal">(optional)</span></span>
            <input
              id="review-customer-name"
              name="customerName"
              autoComplete="name"
              maxLength={100}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="How you’d like to be credited"
              className="min-h-12 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] px-4 text-[var(--site-text)] placeholder:text-[var(--site-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)]"
            />
          </label>

          <fieldset>
            <legend className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--site-text-muted)]">Rating</legend>
            <div className="mt-2 flex items-center gap-1" aria-label="Choose a rating from 1 to 5 stars">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={rating === value}
                  aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                  onClick={() => setRating(value)}
                  className={`rounded px-1 text-3xl leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary-text)] ${value <= rating ? "text-[var(--site-brand-primary-text)]" : "text-[var(--site-border)] hover:text-[var(--site-brand-primary-text)]"}`}
                >
                  ★
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block space-y-2 text-sm font-medium text-[var(--site-text-muted)]" htmlFor="customer-review-text">
            <span className="uppercase tracking-[0.14em]">Your review</span>
            <textarea
              id="customer-review-text"
              name="review"
              rows={5}
              maxLength={MAX_REVIEW_LENGTH}
              value={review}
              onChange={(event) => setReview(event.target.value)}
              placeholder="Share your experience…"
              className="min-h-32 w-full resize-y rounded-xl border border-[var(--site-border)] bg-[var(--site-background)] px-4 py-3 text-[var(--site-text)] placeholder:text-[var(--site-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)]"
              aria-invalid={Boolean(error && !review.trim())}
              aria-describedby={error ? "customer-review-error review-character-count" : "review-character-count"}
            />
            <span id="review-character-count" className="block text-xs font-normal" aria-live="polite">
              {review.length}/{MAX_REVIEW_LENGTH}
            </span>
          </label>

          {error ? <p id="customer-review-error" role="alert" className="text-sm font-medium text-[var(--site-brand-accent-text)]">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--site-brand-primary)] px-5 py-3 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? "Submitting review…" : "Submit review"}
          </button>
        </form>
      )}
    </section>
  );
};

export default CustomerReviewForm;
