import { useEffect, useState } from "react";
import { fetchCustomerReviews, updateCustomerReviewStatus } from "@/services/customerReviews";

const CustomerReviewSubmissions = ({ offeringsBySection, purchases }) => {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchCustomerReviews()
      .then((items) => {
        if (active) setReviews(items);
      })
      .catch(() => {
        if (active) setError("Customer review submissions aren't available. Apply supabase/add_customer_reviews.sql to enable them.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const offeringTitle = (id) => Object.values(offeringsBySection).flat().find((offering) => offering.id === id)?.title || id;
  const matchingPurchase = (review) => purchases.find((purchase) => {
    const order = review.order_number.trim().toLowerCase();
    const matchingOrder = [purchase.order_id, purchase.payment_id].filter(Boolean)
      .some((value) => String(value).trim().toLowerCase() === order);
    return matchingOrder && purchase.offering_id === review.offering_id && purchase.status === "paid";
  });
  const setStatus = async (review, status) => {
    if (status === "rejected" && !window.confirm(review.status === "approved" ? "Unpublish this review?" : "Reject this review?")) return;
    setUpdatingId(review.id);
    try {
      await updateCustomerReviewStatus(review.id, status);
      setReviews((items) => items.map((item) => item.id === review.id ? { ...item, status } : item));
    } catch {
      setError("We couldn't update this review. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section aria-labelledby="customer-review-submissions-heading" className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5">
      <div className="mb-5">
        <h2 id="customer-review-submissions-heading" className="text-lg font-semibold text-[var(--site-text)]">Customer submissions</h2>
        <p className="mt-1 text-xs text-[var(--site-text-muted)]">Check the order number, then approve a review to show it on its offering page.</p>
      </div>
      {error ? <p role="alert" className="rounded-xl border border-[var(--site-brand-accent)]/30 bg-[var(--site-brand-accent)]/10 p-4 text-sm text-[var(--site-brand-accent-text)]">{error}</p> : null}
      {loading ? <p role="status" className="text-sm text-[var(--site-text-muted)]">Loading customer reviews...</p> : null}
      {!loading && !error && reviews.length === 0 ? <p className="rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5 text-sm text-[var(--site-text-muted)]">No customer reviews have been submitted yet.</p> : null}
      <div className="space-y-4">
        {reviews.map((review) => {
          const purchaseMatched = matchingPurchase(review);
          return (
            <article key={review.id} className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[var(--site-text)]">{offeringTitle(review.offering_id)}</h3>
                  <p className="mt-1 text-xs text-[var(--site-text-muted)]">Order {review.order_number} · {review.customer_name || "Anonymous"} · {new Date(review.created_at).toLocaleDateString()}</p>
                  <p className={`mt-2 text-xs font-medium ${purchaseMatched ? "text-[var(--site-brand-primary-light-text)]" : "text-[var(--site-brand-accent-text)]"}`}>
                    {purchaseMatched ? "Matched to a paid purchase" : "No matching paid purchase. Check manually before publishing."}
                  </p>
                </div>
                <span className="rounded-full border border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 px-3 py-1 text-xs font-medium capitalize text-[var(--site-brand-primary-light-text)]">{review.status}</span>
              </div>
              <p className="mt-3 text-sm tracking-widest text-[var(--site-brand-primary-text)]" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--site-text-muted)]">{review.review}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {review.status === "pending" ? <button type="button" onClick={() => setStatus(review, "approved")} disabled={updatingId === review.id} className="rounded-full bg-[var(--site-brand-primary)] px-4 py-2 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)] disabled:opacity-60">{updatingId === review.id ? "Saving..." : "Approve and publish"}</button> : null}
                {review.status === "approved" || review.status === "pending" ? <button type="button" onClick={() => setStatus(review, "rejected")} disabled={updatingId === review.id} className="rounded-full border border-[var(--site-border)] px-4 py-2 text-sm font-semibold text-[var(--site-text)] hover:bg-[var(--site-background)] disabled:opacity-60">{review.status === "approved" ? "Unpublish" : "Reject"}</button> : null}
                {review.status === "rejected" ? <button type="button" onClick={() => setStatus(review, "pending")} disabled={updatingId === review.id} className="rounded-full border border-[var(--site-border)] px-4 py-2 text-sm font-semibold text-[var(--site-text)] hover:bg-[var(--site-background)] disabled:opacity-60">Return to pending</button> : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default CustomerReviewSubmissions;
