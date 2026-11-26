import { Plus, X } from "lucide-react";
import { SimpleEditor } from "../../components/tiptap-templates/simple/simple-editor";

const FAQsTab = ({ state, actions }) => {
  const { isSavingFaqs, siteSettingsEditor } = state;
  const { handleSaveFaqs, updateSiteFaqs } = actions;
  const faqs = siteSettingsEditor.faqs || [];

  const updateFaq = (index, key, value) => {
    const nextFaqs = [...faqs];
    nextFaqs[index] = { ...nextFaqs[index], [key]: value };
    updateSiteFaqs(nextFaqs);
  };

  return (
    <section className="space-y-6 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5 sm:p-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--site-brand-primary-text)]">Public website</p>
          <h2 className="mt-2 text-2xl font-semibold text-[var(--site-text)]">Frequently asked questions</h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--site-text-muted)]">
            Manage the questions and answers shown in the storefront FAQ section.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updateSiteFaqs([...faqs, { question: "New Question", answer: "The answer..." }])}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-4 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:bg-[var(--site-brand-primary)]/20"
        >
          <Plus className="h-4 w-4" />
          Add FAQ
        </button>
      </header>

      <div className="space-y-4">
        {faqs.length ? faqs.map((faq, index) => (
          <article key={index} className="relative space-y-4 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4 sm:p-5">
            <button
              type="button"
              onClick={() => {
                if (!window.confirm("Delete this FAQ?")) return;
                updateSiteFaqs(faqs.filter((_, faqIndex) => faqIndex !== index));
              }}
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--site-text-muted)] transition hover:bg-[var(--site-brand-accent)]/10 hover:text-[var(--site-brand-accent-text)]"
              title="Delete FAQ"
              aria-label={`Delete FAQ ${index + 1}`}
            >
              <X className="h-4 w-4" />
            </button>
            <label className="block space-y-1.5 pr-10">
              <span className="text-sm font-medium text-[var(--site-text)]">Question</span>
              <input
                type="text"
                value={faq.question || ""}
                onChange={(event) => updateFaq(index, "question", event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] px-3 text-sm text-[var(--site-text)]"
                placeholder="What should visitors know first?"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[var(--site-text)]">Answer</span>
              <SimpleEditor
                value={faq.answer || ""}
                onChange={(value) => updateFaq(index, "answer", value)}
                minHeightClass="min-h-[8rem]"
                placeholder="Write the answer here..."
              />
            </label>
          </article>
        )) : (
          <div className="rounded-2xl border border-dashed border-[var(--site-border)] bg-[var(--site-background)]/10 p-6 text-sm text-[var(--site-text-muted)]">
            No FAQs yet. Add one to populate the public FAQ section.
          </div>
        )}
      </div>

      <footer className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--site-brand-primary)]/20 bg-[var(--site-background)]/90 px-4 py-3 shadow-xl backdrop-blur-md">
        <p className="text-sm text-[var(--site-text-muted)]">FAQs are saved with site content.</p>
        <button
          type="button"
          onClick={handleSaveFaqs}
          disabled={isSavingFaqs}
          className="min-h-10 rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSavingFaqs ? "Saving..." : "Save FAQs"}
        </button>
      </footer>
    </section>
  );
};

export default FAQsTab;