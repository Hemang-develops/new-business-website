const SharedContentTab = ({ state, actions }) => {
  const { globalEditor, isSavingGlobal } = state;
  const { handleSaveGlobalContent, updateGlobalEditor } = actions;
  return (
    <section className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-[var(--site-text)]">Shared Checkout Content</h2>
        <p className="mt-1 text-xs text-[var(--site-text-muted)]">
          Shared copy that applies across checkout and buy pages. Website FAQs now live in the Website tab.
        </p>
      </div>
      <div className="space-y-4">
        <div className="flex flex-col gap-4">
          <label className="space-y-1 text-xs text-[var(--site-text-muted)]">
            <span>Optional checkout newsletter checkbox</span>
            <input
              type="text"
              value={globalEditor.newsletterConsentLabel || ""}
              onChange={(event) => updateGlobalEditor("newsletterConsentLabel", event.target.value)}
              placeholder="Keep me in the circle — occasional letters from Nehal about new offerings, spells, and openings. Optional; unsubscribe anytime."
              className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
            />
          </label>
          {[
            ["manualInstructionsText", "Manual instructions (one per line)"],
            ["legalNotesText", "Legal notes (one per line)"],
            ["closingNotesText", "Closing notes (one per line)"],
          ].map(([key, label]) => (
            <label key={key} className="space-y-1 text-xs text-[var(--site-text-muted)]">
              <span>{label}</span>
              <textarea
                value={globalEditor[key] || ""}
                onChange={(event) => updateGlobalEditor(key, event.target.value)}
                rows={6}
                className="w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/40 px-3 py-2 text-sm text-[var(--site-text-muted)]"
              />
            </label>
          ))}
        </div>

        <div className="sticky bottom-4 z-50 mt-8 flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--site-brand-primary)]/20 bg-[var(--site-background)]/80 px-4 py-3 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={handleSaveGlobalContent}
            disabled={isSavingGlobal}
            className="rounded-full bg-[var(--site-brand-primary)] px-5 py-2 text-sm font-semibold text-[var(--site-on-primary)] shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
          >
            {isSavingGlobal ? "Saving..." : "Save shared content"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default SharedContentTab;
