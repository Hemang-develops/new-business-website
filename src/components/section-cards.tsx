"use client"

import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface DashboardStats {
  courseRevenueLabel?: string
  totalSubscribers?: number
  courseEnrollments?: number
}

export function SectionCards({ stats }: { stats?: DashboardStats }) {
  const cards = [
    { label: "Total Revenue", value: stats?.courseRevenueLabel || "No volume", note: "From recorded purchases" },
    { label: "New Subscribers", value: stats?.totalSubscribers ?? 0, note: "Confirmed newsletter subscribers" },
    { label: "Active Subscriptions", value: "Not tracked", note: "No subscription billing table configured" },
    { label: "Course Enrollments", value: stats?.courseEnrollments ?? 0, note: "Recorded course access" },
  ]
  return (
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {cards.map((card) => <Card key={card.label} className="@container/card border border-[var(--site-border)] bg-[var(--site-surface)] shadow-lg ring-0"><CardHeader><CardDescription className="text-[15px] text-[var(--site-text-muted)]">{card.label}</CardDescription><CardTitle className="text-2xl font-semibold tabular-nums text-[var(--site-text)] @[250px]/card:text-3xl">{card.value}</CardTitle></CardHeader><CardFooter className="flex-col items-start gap-1.5 text-sm"><div className="text-[var(--site-text-muted)]">{card.note}</div></CardFooter></Card>)}
    </div>
  )
}
