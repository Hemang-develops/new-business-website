import { createEmptyReview } from "./catalogAdminConfig";
import ImageUploader from "@/components/ui/ImageUploader";
import CustomerReviewSubmissions from "./CustomerReviewSubmissions";

const ReviewsTab = ({ state, actions }) => {
  const {
    isSavingReviews,
    offeringsBySection,
    reviewsEditor,
    sections,
    uploadingTarget,
  } = state;
  const {
    handleReviewImageUpload,
    handleSaveReviews,
    setReviewsEditor,
    updateReviewEditor,
  } = actions;
  return (
    <div className="space-y-8">
    <section className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-[var(--site-text)]">Reviews</h2>
        <p className="mt-1 text-xs text-[var(--site-text-muted)]">
          Manage multiple reviews for home testimonials and product-specific buy pages.
        </p>
      </div>
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setReviewsEditor((prev) => [...prev, { ...createEmptyReview(), sort_order: prev.length }])}
          className="rounded-full border border-[var(--site-brand-primary)]/50 bg-[var(--site-brand-primary)]/10 px-4 py-2 text-sm font-semibold text-[var(--site-brand-primary-light-text)]"
        >
          Add review
        </button>

        <div className="space-y-4">
          {reviewsEditor.map((review, index) => (
            <div key={review.id} className="space-y-3 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Placement</span>
                  <select
                    value={review.placement || "home"}
                    onChange={(event) => updateReviewEditor(index, "placement", event.target.value)}
                    className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                  >
                    <option value="home" className="bg-[var(--site-background)]">Home</option>
                    <option value="buy" className="bg-[var(--site-background)]">Buy (product specific)</option>
                    <option value="global" className="bg-[var(--site-background)]">Buy (global)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Product type</span>
                  <select
                    value={review.section_id || ""}
                    onChange={(event) =>
                      setReviewsEditor((prev) =>
                        prev.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, section_id: event.target.value, offering_id: "" }
                            : entry,
                        ),
                      )
                    }
                    className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                  >
                    <option value="" className="bg-[var(--site-background)]">None</option>
                    {sections.map((section) => (
                      <option key={section.id} value={section.id} className="bg-[var(--site-background)]">
                        {section.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Product (optional)</span>
                  <select
                    value={review.offering_id || ""}
                    onChange={(event) => updateReviewEditor(index, "offering_id", event.target.value)}
                    className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                  >
                    <option value="" className="bg-[var(--site-background)]">None</option>
                    {(offeringsBySection[review.section_id] || []).map((offering) => (
                      <option key={offering.id} value={offering.id} className="bg-[var(--site-background)]">
                        {offering.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Heading</span>
                  <input
                    value={review.heading || ""}
                    onChange={(event) => updateReviewEditor(index, "heading", event.target.value)}
                    className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                  />
                </label>

                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Author</span>
                  <input
                    value={review.author || ""}
                    onChange={(event) => updateReviewEditor(index, "author", event.target.value)}
                    className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                  />
                </label>

                <fieldset className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <legend>Star rating (optional)</legend>
                  <div className="flex items-center gap-1" role="group" aria-label="Review star rating">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button key={rating} type="button" aria-label={`${rating} star${rating === 1 ? "" : "s"}`} aria-pressed={Number(review.rating) === rating} onClick={() => updateReviewEditor(index, "rating", Number(review.rating) === rating ? null : rating)} className={`text-2xl transition ${Number(review.rating) >= rating ? "text-[var(--site-brand-primary-text)]" : "text-[var(--site-text-muted)] hover:text-[var(--site-brand-primary-text)]"}`}>
                        {Number(review.rating) >= rating ? "★" : "☆"}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Review image URL</span>
                  <div className="flex items-center gap-2">
                    <input
                      value={review.image_url || ""}
                      onChange={(event) => updateReviewEditor(index, "image_url", event.target.value)}
                      className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                    />
                    <ImageUploader
                      label={uploadingTarget === `review-image-${index}` ? "Uploading..." : "Upload image"}
                      disabled={uploadingTarget === `review-image-${index}`}
                      onPick={(file) => handleReviewImageUpload(file, index)}
                    />
                    {review.image_url ? (
                      <a
                        href={review.image_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-[var(--site-text-muted)] underline-offset-4 hover:text-[var(--site-text)] hover:underline"
                      >
                        Preview image
                      </a>
                    ) : null}
                  </div>
                </label>

                <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                  <span>Review image alt</span>
                  <input
                    value={review.image_alt || ""}
                    onChange={(event) => updateReviewEditor(index, "image_alt", event.target.value)}
                    className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                  />
                </label>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--site-text-muted)]">
                    <input
                      type="checkbox"
                      checked={Boolean(review.is_active)}
                      onChange={(event) => updateReviewEditor(index, "is_active", event.target.checked)}
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Delete this review? It will be removed when you save.")) {
                        setReviewsEditor((prev) => prev.filter((_, entryIndex) => entryIndex !== index));
                      }
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--site-border)] bg-[var(--site-surface)] text-lg leading-none text-[var(--site-text-muted)] transition hover:border-[var(--site-brand-accent)]/40 hover:bg-[var(--site-brand-accent)]/10 hover:text-[var(--site-brand-accent-text)]"
                    aria-label="Delete review"
                  >
                    <span aria-hidden="true">&times;</span>
                  </button>
                </div>
              </div>

              <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
                <span>Quote</span>
                <textarea
                  value={review.quote || ""}
                  onChange={(event) => updateReviewEditor(index, "quote", event.target.value)}
                  rows={4}
                  className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
                />
              </label>
            </div>
          ))}
        </div>

        <div className="sticky bottom-4 z-50 mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--site-brand-primary)]/20 bg-[var(--site-background)]/80 px-4 py-3 shadow-2xl backdrop-blur-md sm:flex-nowrap">
          <button
            type="button"
            onClick={handleSaveReviews}
            disabled={isSavingReviews}
            className="rounded-full bg-[var(--site-brand-primary)] px-5 py-2 text-sm font-semibold text-[var(--site-on-primary)] shadow-md transition-transform hover:scale-[1.02] hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)] active:scale-[0.98] disabled:opacity-60"
          >
            {isSavingReviews ? "Saving..." : "Save reviews"}
          </button>
          <p className="hidden text-sm text-[var(--site-text-muted)] md:block">Changes will be saved across all pages where these reviews appear.</p>
        </div>
      </div>
    </section>
    <CustomerReviewSubmissions offeringsBySection={offeringsBySection} purchases={state.purchases} />
    </div>
  );
};

export default ReviewsTab;
