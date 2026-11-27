import { Link, useLocation } from "react-router-dom";
import RichTextContent from "../../components/ui/RichTextContent";

const LegalPage = ({ title, intro, sections = [], docUrl = null, content = "" }) => {
  const embedded = new URLSearchParams(useLocation().search).get("embedded") === "1";
  return (
    <div className="storefront-theme min-h-screen">
      <main>
      <div className={`mx-auto flex max-w-4xl flex-col px-6 ${embedded ? "py-4" : "py-16"} sm:px-8 lg:px-10`}>
        {!embedded && <Link
          to="/"
          className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-4 py-2 text-sm font-medium text-[var(--site-text-muted)] transition hover:border-[var(--site-brand-primary)]/40 hover:bg-[var(--site-brand-primary)]/10 hover:text-[var(--site-brand-primary-text)]"
        >
          ← Back to home
        </Link>}

        <div className={`${embedded ? "mt-0" : "mt-8"} rounded-[2rem] border border-[var(--site-border)] bg-[var(--site-surface)] p-8 text-[var(--site-text)] shadow-lg sm:p-10 lg:p-12`}>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--site-brand-primary-light-text)]">Legal information</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--site-text-muted)]">{intro}</p>

          {/* Document Viewer */}
          {docUrl ? (
            <div className="mt-10">
              {docUrl.toLowerCase().endsWith('.pdf') ? (
                <embed
                  src={docUrl}
                  type="application/pdf"
                  width="100%"
                  height="600"
                  className="rounded-lg border border-[var(--site-border)]"
                />
              ) : (
                <a
                  href={docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-6 py-3 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)]"
                >
                  📄 Download Document
                </a>
              )}
            </div>
          ) : content ? (
            <RichTextContent value={content} className="mt-10 text-[var(--site-text)]" />
          ) : (
            <div className="mt-10 space-y-8">
              {sections.map((section, index) => (
                <section key={`${title}-${index}`} className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/60 p-6">
                  <h2 className="text-lg font-semibold text-[var(--site-text)]">{section.heading}</h2>
                  <div className="mt-3 space-y-3 text-sm leading-7 text-[var(--site-text-muted)]">
                    {Array.isArray(section.body) ? (
                      section.body.map((paragraph, paragraphIndex) => <p key={`${section.heading}-${paragraphIndex}`}>{paragraph}</p>)
                    ) : (
                      <p>{section.body}</p>
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
      </main>
    </div>
  );
};

export default LegalPage;
