import { useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { importNewsletterEmails, parseNewsletterEmails } from "@/services/newsletter";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

const NewsletterImport = () => {
  const [fileName, setFileName] = useState("");
  const [emails, setEmails] = useState([]);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [hasConsent, setHasConsent] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState(null);
  const toast = useToast();

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      toast.error("Choose a file smaller than 5 MB.");
      return;
    }

    try {
      const parsed = parseNewsletterEmails(await file.text());
      setFileName(file.name);
      setEmails(parsed.emails);
      setDuplicateCount(parsed.duplicates);
      setHasConsent(false);
      setResult(null);
      if (!parsed.emails.length) toast.error("No valid email addresses were found in that file.");
    } catch (error) {
      toast.error(error?.message || "Unable to read the selected file.");
    }
  };

  const clearImport = () => {
    setFileName("");
    setEmails([]);
    setDuplicateCount(0);
    setHasConsent(false);
    setResult(null);
  };

  const runImport = async () => {
    if (!hasConsent || !emails.length) return;
    setIsImporting(true);
    setResult(null);
    try {
      const importResult = await importNewsletterEmails(emails);
      setResult(importResult);
      toast.success(`${importResult.imported} email${importResult.imported === 1 ? "" : "s"} imported.`);
    } catch (error) {
      toast.error(error?.message || "Unable to import email addresses.");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5 sm:p-7">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--site-brand-primary-text)]">Subscriber list</p>
        <h3 className="mt-2 text-2xl font-semibold text-[var(--site-text)]">Import email addresses</h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--site-text-muted)]">
          Select a CSV or text file. Email addresses are extracted from its contents; names and other columns are ignored.
        </p>
      </header>

      {!fileName ? (
        <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[var(--site-border)] bg-[var(--site-background)]/20 px-5 text-center transition hover:border-[var(--site-brand-primary)]">
          <Upload className="h-6 w-6 text-[var(--site-brand-primary-text)]" />
          <span className="text-sm font-semibold text-[var(--site-text)]">Choose a CSV or TXT file</span>
          <span className="text-xs text-[var(--site-text-muted)]">Maximum size: 5 MB</span>
          <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={handleFile} />
        </label>
      ) : (
        <div className="space-y-4 rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="h-5 w-5 shrink-0 text-[var(--site-brand-primary-text)]" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--site-text)]">{fileName}</p>
                <p className="mt-0.5 text-xs text-[var(--site-text-muted)]">
                  {emails.length} unique valid email{emails.length === 1 ? "" : "s"}{duplicateCount ? ` · ${duplicateCount} duplicate${duplicateCount === 1 ? "" : "s"} removed` : ""}
                </p>
              </div>
            </div>
            <button type="button" onClick={clearImport} aria-label="Clear selected import" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--site-text-muted)] transition hover:bg-[var(--site-surface)] hover:text-[var(--site-text)]">
              <X className="h-4 w-4" />
            </button>
          </div>

          {emails.length ? (
            <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/40 p-3">
              <ul className="space-y-1 text-sm text-[var(--site-text)]">
                {emails.slice(0, 20).map((email) => <li key={email} className="break-all">{email}</li>)}
                {emails.length > 20 ? <li className="pt-1 text-xs text-[var(--site-text-muted)]">And {emails.length - 20} more</li> : null}
              </ul>
            </div>
          ) : null}

          <label className="flex items-start gap-3 rounded-xl border border-[var(--site-border)] p-3 text-sm text-[var(--site-text)]">
            <input type="checkbox" checked={hasConsent} onChange={(event) => setHasConsent(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--site-brand-primary)]" />
            <span>I confirm these people consented to receive marketing emails. Existing subscribers are skipped, and previously suppressed addresses stay unsubscribed.</span>
          </label>

          <button type="button" onClick={() => void runImport()} disabled={!hasConsent || !emails.length || isImporting} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)] disabled:cursor-not-allowed disabled:opacity-50">
            <Upload className="h-4 w-4" />
            {isImporting ? "Importing..." : "Import subscribers"}
          </button>
        </div>
      )}

      {result ? (
        <div role="status" className="rounded-2xl border border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 p-4 text-sm text-[var(--site-text)]">
          Imported {result.imported}; skipped {result.alreadyPresent} existing and {result.suppressed} suppressed addresses.
        </div>
      ) : null}
    </section>
  );
};

export default NewsletterImport;