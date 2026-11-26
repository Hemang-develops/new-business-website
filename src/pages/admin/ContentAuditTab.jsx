import { useState } from "react";
import TablePagination from "./TablePagination";

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date instanceof Date && !Number.isNaN(date.getTime())
    ? date.toLocaleString()
    : "-";
};

const getPayloadSummary = (payload) => {
  if (payload == null) {
    return "No payload available";
  }
  const text = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  return text.split("\n")[0].slice(0, 120);
};

const ContentAuditTab = ({ contentAuditTrail = [] }) => {
  const visibleTrail = contentAuditTrail.slice(0, 100);
  const recentChanges = visibleTrail.length;
  const pageSize = 10;
  const [pageIndex, setPageIndex] = useState(0);
  const pageCount = Math.max(1, Math.ceil(recentChanges / pageSize));
  const currentPageIndex = Math.min(pageIndex, pageCount - 1);
  const pageTrail = visibleTrail.slice(currentPageIndex * pageSize, (currentPageIndex + 1) * pageSize);

  return (
    <section className="space-y-6 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5">
      <div>
        <h2 className="text-lg font-semibold text-[var(--site-text)]">Content Audit Trail</h2>
        <p className="mt-1 text-xs text-[var(--site-text-muted)]">
          Review the latest content revisions for courses and site settings from the storefront audit trail.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">Tracked changes</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--site-text)]">{contentAuditTrail.length}</p>
        </div>
        <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">Recent entries</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--site-text)]">{recentChanges}</p>
        </div>
        <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">Current revisions</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--site-text)]">
            {contentAuditTrail.filter((item) => item.is_current).length}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
        <table className="min-w-full text-left text-sm text-[var(--site-text-muted)]">
          <thead className="border-b border-[var(--site-border)] text-[var(--site-text-muted)]">
            <tr>
              <th className="py-3 pr-6">When</th>
              <th className="py-3 pr-6">Type</th>
              <th className="py-3 pr-6">Content</th>
              <th className="py-3 pr-6">Changed by</th>
              <th className="py-3 pr-6">Revision</th>
              <th className="py-3 pr-6">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {pageTrail.map((row, index) => (
              <tr key={`${row.content_type}-${row.content_id}-${row.revision_number}-${index}`} className="hover:bg-[var(--site-surface)]/5">
                <td className="py-3 pr-6">{formatDate(row.changed_at)}</td>
                <td className="py-3 pr-6 capitalize">{row.content_type}</td>
                <td className="py-3 pr-6 font-medium text-[var(--site-text-muted)]">{row.content_title}</td>
                <td className="py-3 pr-6">{row.changed_by}</td>
                <td className="py-3 pr-6">{row.revision_number}</td>
                <td className="py-3 pr-6">{getPayloadSummary(row.change_summary || row.change_payload)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <TablePagination
          pageIndex={currentPageIndex}
          pageSize={pageSize}
          totalItems={recentChanges}
          onPageChange={setPageIndex}
        />
      </div>
    </section>
  );
};

export default ContentAuditTab;
