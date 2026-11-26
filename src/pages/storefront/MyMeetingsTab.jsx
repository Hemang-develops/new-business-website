import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CalendarDays, Clock, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useGsapPulse } from "../../hooks/useGsapMotion";
import { getUserMeetings } from "../../services/userMeetings";

const formatDate = (value) => {
  if (!value) return null;
  return new Date(value).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return null;
  return new Date(value).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const STATUS = {
  pending: {
    label: "Awaiting schedule",
    className: "border-[var(--site-brand-accent)]/40 bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)]",
  },
  confirmed: {
    label: "Confirmed",
    className: "border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]",
  },
  rescheduled: {
    label: "Rescheduled",
    className: "border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]",
  },
  ongoing: {
    label: "In progress",
    className: "border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]",
  },
  completed: {
    label: "Completed",
    className: "border-[var(--site-border)] bg-[var(--site-surface)]/[0.06] text-[var(--site-text-muted)]",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-[var(--site-brand-accent)]/40 bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)]",
  },
  revoked: {
    label: "Access revoked",
    className: "border-[var(--site-brand-accent)]/40 bg-[var(--site-brand-accent)]/10 text-[var(--site-brand-accent-text)]",
  },
};

/**
 * Keep only sessions that are upcoming, in progress, or awaiting a schedule.
 */
const groupMeetings = (meetings) => {
  const now = new Date();
  const upcoming = [];
  const pending = [];
  const ongoing = [];

  for (const m of meetings) {
    const scheduledTime = m.scheduledAt ? Date.parse(m.scheduledAt) : Number.NaN;

    if (["completed", "cancelled", "revoked"].includes(m.status)) {
      continue;
    } else if (m.status === "ongoing") {
      ongoing.push(m);
    } else if (Number.isFinite(scheduledTime) && scheduledTime >= now.getTime()) {
      upcoming.push(m);
    } else if (!Number.isFinite(scheduledTime) || m.status === "pending") {
      pending.push(m);
    } else {
      continue;
    }
  }

  return { upcoming, ongoing, pending };
};

// ─── Component ───────────────────────────────────────────────────────────────

const MyMeetingsTab = () => {
  const { user } = useAuth();
  const pageRef = useRef(null);
  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useGsapPulse(pageRef, "[data-gsap-pulse]", [isLoading]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setLoadError(false);
      try {
        const data = await getUserMeetings(user?.email, user?.id);
        setMeetings(data);
      } catch (error) {
        console.error("[MyMeetingsTab] Could not load current bookings", error);
        setMeetings([]);
        setLoadError(true);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [user?.email, user?.id]);

  const { upcoming, ongoing, pending } = groupMeetings(meetings);

  return (
    <div
      ref={pageRef}
      className="rounded-3xl border border-[var(--site-border)] bg-[var(--site-surface)]/[0.04] p-5 shadow-2xl shadow-lg"
    >
      {/* Header */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--site-brand-primary-text)]">
            Scheduled sessions
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold text-[var(--site-text)]">My Meetings</h2>
            {meetings.length !== 0 && (
              <span className="rounded-full border border-[var(--site-brand-primary)]/30 bg-[var(--site-brand-primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--site-brand-primary-text)]">
                {meetings.length} total
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mt-6">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                data-gsap-pulse
                className="h-44 rounded-2xl border border-[var(--site-border)] bg-[var(--site-surface)]/5"
              />
            ))}
          </div>
        ) : loadError ? (
          <div role="alert" className="rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-6 text-sm text-[var(--site-text-muted)]">
            Your current bookings could not be loaded. Please refresh and try again.
          </div>
        ) : meetings.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col gap-8">
            <MeetingGroup label="Upcoming" items={upcoming} />
            <MeetingGroup label="In progress" items={ongoing} />
            <MeetingGroup label="Awaiting Schedule" items={pending} />
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Group ────────────────────────────────────────────────────────────────────

const MeetingGroup = ({ label, items }) => {
  if (!items.length) return null;
  return (
    <section>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--site-text)]">
        {label}
      </p>
      <div className="flex flex-col gap-4 xl:flex-row xl:flex-wrap">
        {items.map((meeting) => (
          <MeetingCard key={meeting.id} meeting={meeting} />
        ))}
      </div>
    </section>
  );
};

// ─── Card ─────────────────────────────────────────────────────────────────────

const MeetingCard = ({ meeting }) => {
  const config = STATUS[meeting.status] ?? STATUS.pending;
  const dateStr = formatDate(meeting.scheduledAt);
  const timeStr = formatTime(meeting.scheduledAt);
  const normalizedDescription = meeting?.description?.replace(/<[^>]+>/g, '') ;

  return (
    <article
      className="flex min-h-44 flex-col rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-5 transition hover:border-[var(--site-brand-primary)]/35 hover:bg-[var(--site-brand-primary)]/[0.06] xl:basis-[calc(50%-0.5rem)]"
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--site-brand-primary)]/25 bg-[var(--site-brand-primary)]/10 text-[var(--site-brand-primary-text)]">
            <Video className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold leading-snug text-[var(--site-text)]">
            {meeting.title}
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${config.className}`}
        >
          {config.label}
        </span>
      </div>

      {/* Description */}
      {normalizedDescription ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[var(--site-text-muted)]">
          {normalizedDescription}
        </p>
      ) : null}

      {/* Notes from admin */}
      {meeting.notes ? (
        <p className="mt-2 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]/5 px-3 py-2 text-xs italic text-[var(--site-text-muted)]">
          {meeting.notes}
        </p>
      ) : null}

      {/* Meta */}
      <div className="mt-auto flex flex-wrap gap-3 pt-4 text-xs text-[var(--site-text-muted)]">
        {meeting.createdAt ? (
          <span>Booked {formatDate(meeting.createdAt)}</span>
        ) : null}
        {dateStr ? (
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-[var(--site-text-muted)]" />
            {dateStr}{timeStr ? ` · ${timeStr}` : ""}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[var(--site-brand-accent-text)]">
            <CalendarDays className="h-3.5 w-3.5" />
            Date to be confirmed
          </span>
        )}
        {meeting.durationMinutes && (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[var(--site-text-muted)]" />
            {meeting.durationMinutes} min
          </span>
        )}
        {meeting.sessionFormat && (
          <span className="inline-flex items-center gap-1.5 capitalize">
            {meeting.sessionFormat}
          </span>
        )}
      </div>

      {/* Actions for the still-active session or paid booking */}
      {(meeting.meetingUrl || meeting.bookingUrl || meeting.manageUrl) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {meeting.meetingUrl && (
            <a
              href={meeting.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]/90"
            >
              Join meeting
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
          {meeting.manageUrl && meeting.scheduledAt && (
            <a
              href={meeting.manageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-5 py-2.5 text-sm font-semibold text-[var(--site-brand-primary-text)] transition hover:bg-[var(--site-brand-primary)]/20"
            >
              Modify booking
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
          {!meeting.scheduledAt && meeting.bookingUrl && (
            <a
              href={meeting.bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--site-brand-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--site-on-primary)] transition hover:bg-[var(--site-brand-primary)]/90"
            >
              Schedule session
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </div>
      )}
    </article>
  );
};

// ─── Empty state ──────────────────────────────────────────────────────────────

const EmptyState = () => (
  <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-[var(--site-border)] bg-[var(--site-background)]/20 p-8 text-center">
    <Video className="h-10 w-10 text-[var(--site-brand-primary-text)]" />
    <p className="mt-4 text-lg font-semibold text-[var(--site-text)]">
      No current sessions or booking access
    </p>
    <p className="mt-2 max-w-md text-sm text-[var(--site-text-muted)]">
      Future sessions and paid bookings waiting to be scheduled will appear here.
    </p>
    <Link
      to="/#programs"
      className="mt-6 inline-flex rounded-full border border-[var(--site-brand-primary)]/40 bg-[var(--site-brand-primary)]/10 px-5 py-2 text-sm font-semibold text-[var(--site-brand-primary-text)] hover:border-[var(--site-brand-primary)] hover:bg-[var(--site-brand-primary)]/20"
    >
      Book a session
    </Link>
  </div>
);

export default MyMeetingsTab;
