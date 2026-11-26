import { SectionCards } from "@/components/section-cards"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DataTable } from "@/components/data-table"

export default function AdminDashboard({ stats }) {
  return (
    <div className="@container/main flex flex-1 flex-col gap-6">
      <div className="rounded-[2rem] border border-[var(--site-border)] bg-[var(--site-surface)] py-4 md:py-6">
        <div className="mb-4 px-4 lg:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--site-brand-primary-text)]">
              Admin Dashboard
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-[var(--site-text)] md:text-4xl">
              Course & Subscriber Management
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--site-text-muted)]">
              Manage user inventory, track subscriber metrics, and monitor course engagement.
            </p>
          </div>
        </div>
        <SectionCards stats={stats} />
        <div className="mt-4 grid gap-4 px-4 lg:grid-cols-4 lg:px-6">
          <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">Courses</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats?.totalCourses ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">All purchases</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats?.totalCoursePurchases ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">Active purchases</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats?.totalCoursePurchases ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">Purchase volume</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats?.courseRevenueLabel || "$0.00"}</p>
          </div>
        </div>
        {stats?.dashboardSummaryViewData ? (
          <div className="mt-4 grid gap-4 px-4 lg:grid-cols-4 lg:px-6">
            <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">New purchases (7d)</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats.newPurchases7d ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">Completions (7d)</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats.dashboardSummaryViewData.completions_7d ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">Revenue (30d)</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">
                {stats.revenue30d || "No volume"}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-4">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--site-text-muted)]">Content changes (30d)</p>
              <p className="mt-2 text-2xl font-semibold text-[var(--site-text)]">{stats.dashboardSummaryViewData.content_changes_30d ?? 0}</p>
            </div>
          </div>
        ) : null}
        <div className="mt-4 px-4 lg:px-6">
          <ChartAreaInteractive data={stats?.chartData} />
        </div>
        <div className="mt-4">
          <DataTable data={stats?.purchases || []} />
        </div>
      </div>
    </div>
  )
}
