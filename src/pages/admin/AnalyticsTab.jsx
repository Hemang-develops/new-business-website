import { useMemo, useState } from "react";
import TablePagination from "./TablePagination";

const formatCurrency = (value) => {
  const amount = Number(value || 0);
  if (Number.isNaN(amount)) {
    return "-";
  }
  return `$${(amount / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatPercent = (value) => {
  const numeric = Number(value || 0);
  if (Number.isNaN(numeric)) {
    return "0%";
  }
  return `${numeric.toFixed(1)}%`;
};

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date instanceof Date && !Number.isNaN(date.getTime())
    ? date.toLocaleString()
    : "-";
};

const AnalyticsTab = ({ offeringAnalytics = [], userLearningPaths = [] }) => {
  const pageSize = 10;
  const [offeringPageIndex, setOfferingPageIndex] = useState(0);
  const [activeLearnerPageIndex, setActiveLearnerPageIndex] = useState(0);
  const [atRiskLearnerPageIndex, setAtRiskLearnerPageIndex] = useState(0);
  const topOfferings = useMemo(
    () => [...offeringAnalytics].sort((a, b) => Number(b.total_sales || 0) - Number(a.total_sales || 0)),
    [offeringAnalytics],
  );
  const activeUsers = useMemo(
    () => userLearningPaths.filter((row) => row.engagement_status === "active"),
    [userLearningPaths],
  );
  const atRiskUsers = useMemo(
    () => userLearningPaths.filter((row) => row.engagement_status === "at_risk"),
    [userLearningPaths],
  );
  const currentOfferingPageIndex = Math.min(offeringPageIndex, Math.max(0, Math.ceil(topOfferings.length / pageSize) - 1));
  const currentActiveLearnerPageIndex = Math.min(activeLearnerPageIndex, Math.max(0, Math.ceil(activeUsers.length / pageSize) - 1));
  const currentAtRiskLearnerPageIndex = Math.min(atRiskLearnerPageIndex, Math.max(0, Math.ceil(atRiskUsers.length / pageSize) - 1));
  const pageOfferings = topOfferings.slice(currentOfferingPageIndex * pageSize, (currentOfferingPageIndex + 1) * pageSize);
  const pageActiveUsers = activeUsers.slice(currentActiveLearnerPageIndex * pageSize, (currentActiveLearnerPageIndex + 1) * pageSize);
  const pageAtRiskUsers = atRiskUsers.slice(currentAtRiskLearnerPageIndex * pageSize, (currentAtRiskLearnerPageIndex + 1) * pageSize);

  return (
    <section className="space-y-6 rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 p-5">
      <div>
        <h2 className="text-lg font-semibold text-[var(--site-text)]">Analytics</h2>
        <p className="mt-1 text-xs text-[var(--site-text-muted)]">
          Live offering and learner signals from the storefront analytics read models.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">Offerings tracked</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--site-text)]">{offeringAnalytics.length}</p>
        </div>
        <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">Active learners</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--site-text)]">{activeUsers.length}</p>
        </div>
        <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">At-risk learners</p>
          <p className="mt-3 text-3xl font-semibold text-[var(--site-text)]">{atRiskUsers.length}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
        <h3 className="text-sm font-semibold text-[var(--site-text)]">Top offerings by sales</h3>
        {topOfferings.length ? (
          <>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-[var(--site-text-muted)]">
              <thead className="border-b border-[var(--site-border)] text-[var(--site-text-muted)]">
                <tr>
                  <th className="py-3 pr-6">Offering</th>
                  <th className="py-3 pr-6">Sales</th>
                  <th className="py-3 pr-6">Revenue</th>
                  <th className="py-3 pr-6">Conversion</th>
                  <th className="py-3 pr-6">Course progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {pageOfferings.map((offering) => (
                  <tr key={offering.offering_id} className="hover:bg-[var(--site-surface)]/5">
                    <td className="py-3 pr-6 font-medium text-[var(--site-text-muted)]">{offering.title || offering.offering_id}</td>
                    <td className="py-3 pr-6">{offering.total_sales ?? 0}</td>
                    <td className="py-3 pr-6">{formatCurrency(offering.total_revenue)}</td>
                    <td className="py-3 pr-6">{formatPercent(offering.conversion_rate)}</td>
                    <td className="py-3 pr-6">{offering.avg_course_progress != null ? `${offering.avg_course_progress.toFixed(1)}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
            <TablePagination
              pageIndex={currentOfferingPageIndex}
              pageSize={pageSize}
              totalItems={topOfferings.length}
              onPageChange={setOfferingPageIndex}
            />
          </>
        ) : (
          <p className="mt-4 text-sm text-[var(--site-text-muted)]">No offering analytics available yet.</p>
        )}
      </div>

      <div className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-background)]/40 p-4">
        <h3 className="text-sm font-semibold text-[var(--site-text)]">Learner engagement</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">Active learners</p>
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-[var(--site-text-muted)]">
                <thead className="border-b border-[var(--site-border)] text-[var(--site-text-muted)]">
                  <tr>
                    <th className="py-3 pr-6">Email</th>
                    <th className="py-3 pr-6">Enrolled</th>
                    <th className="py-3 pr-6">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {pageActiveUsers.map((profile) => (
                    <tr key={profile.user_id} className="hover:bg-[var(--site-surface)]/5">
                      <td className="py-3 pr-6 font-medium text-[var(--site-text-muted)]">{profile.email}</td>
                      <td className="py-3 pr-6">{profile.total_enrolled ?? 0}</td>
                      <td className="py-3 pr-6">{profile.avg_course_progress != null ? `${profile.avg_course_progress.toFixed(1)}%` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              pageIndex={currentActiveLearnerPageIndex}
              pageSize={pageSize}
              totalItems={activeUsers.length}
              onPageChange={setActiveLearnerPageIndex}
            />
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--site-text-muted)]">At-risk learners</p>
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-[var(--site-text-muted)]">
                <thead className="border-b border-[var(--site-border)] text-[var(--site-text-muted)]">
                  <tr>
                    <th className="py-3 pr-6">Email</th>
                    <th className="py-3 pr-6">Current</th>
                    <th className="py-3 pr-6">Last activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {pageAtRiskUsers.map((profile) => (
                    <tr key={profile.user_id} className="hover:bg-[var(--site-surface)]/5">
                      <td className="py-3 pr-6 font-medium text-[var(--site-text-muted)]">{profile.email}</td>
                      <td className="py-3 pr-6">{profile.currently_learning ?? 0}</td>
                      <td className="py-3 pr-6">{formatDate(profile.last_activity_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              pageIndex={currentAtRiskLearnerPageIndex}
              pageSize={pageSize}
              totalItems={atRiskUsers.length}
              onPageChange={setAtRiskLearnerPageIndex}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default AnalyticsTab;
