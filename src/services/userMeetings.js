import { supabase } from "../supabase-client";

const applyUserFilter = (query, normalizedEmail, userId) => {
  if (normalizedEmail && userId) {
    return query.or(`customer_email.ilike.${normalizedEmail},user_id.eq.${userId}`);
  }
  return userId
    ? query.eq("user_id", userId)
    : query.ilike("customer_email", normalizedEmail);
};

const isCurrent = (expiresAt) => !expiresAt || Date.parse(expiresAt) > Date.now();
const isBookingPurchase = (purchase) =>
  purchase.fulfillment_mode === "booking" ||
  purchase.offering?.fulfillment_mode === "booking" ||
  purchase.offering?.booking_enabled === true ||
  purchase.offering?.cta_type === "booking" ||
  Boolean(purchase.offering?.booking_url);

const bookingManageUrl = (provider, paymentId) =>
  provider === "calcom" && paymentId
    ? `https://app.cal.com/reschedule/${encodeURIComponent(paymentId)}`
    : "";

/** Fetches upcoming appointments and paid booking purchases awaiting a time. */
export const getUserMeetings = async (userEmail, userId) => {
  if (!userEmail && !userId) return [];

  const normalizedEmail = String(userEmail || "").trim().toLowerCase();
  const bookingQuery = applyUserFilter(
    supabase
      .from("storefront_booking_access")
      .select(`
        id, offering_id, customer_email, customer_name, scheduled_at,
        duration_minutes, meeting_url, notes, status, created_at,
        revoked_at, payment_provider, payment_id,
        offering:storefront_offerings (
          id, title, summary, long_description, booking_url,
          duration_minutes, session_format
        )
      `),
    normalizedEmail,
    userId,
  );
  const purchaseQuery = applyUserFilter(
    supabase
      .from("storefront_purchases")
      .select(`
        id, offering_id, customer_email, created_at, expires_at, fulfillment_mode,
        offering:storefront_offerings (
          id, title, summary, long_description, booking_url,
          duration_minutes, session_format, fulfillment_mode,
          booking_enabled, cta_type
        )
      `)
      .eq("status", "paid"),
    normalizedEmail,
    userId,
  );

  const [{ data: bookingRows, error: bookingError }, { data: purchases, error: purchaseError }] =
    await Promise.all([bookingQuery.order("created_at", { ascending: false }), purchaseQuery.order("created_at", { ascending: false })]);

  if (bookingError || purchaseError) {
    console.error("[userMeetings] Failed loading profile bookings", {
      bookingError: bookingError?.message,
      purchaseError: purchaseError?.message,
    });
    throw bookingError || purchaseError;
  }

  const now = Date.now();
  // Consume purchases already represented by an appointment, including old
  // appointments that are intentionally omitted from the profile view.
  const unmatchedPurchases = (purchases || []).filter(
    (purchase) => isCurrent(purchase.expires_at) && isBookingPurchase(purchase),
  );
  for (const row of bookingRows || []) {
    if (row.revoked_at || row.status === "cancelled") continue;
    const matchIndex = unmatchedPurchases.findIndex((purchase) =>
      purchase.offering_id === row.offering_id &&
      String(purchase.customer_email || "").toLowerCase() === String(row.customer_email || "").toLowerCase() &&
      Date.parse(purchase.created_at || "") <= Date.parse(row.created_at || ""),
    );
    if (matchIndex >= 0) unmatchedPurchases.splice(matchIndex, 1);
  }

  const activeBookings = (bookingRows || [])
    .filter((row) => {
      if (row.revoked_at || ["cancelled", "completed"].includes(row.status)) return false;
      const start = Date.parse(row.scheduled_at || "");
      const duration = Number(row.duration_minutes || row.offering?.duration_minutes || 0);
      return !Number.isFinite(start) || start >= now || (duration > 0 && start + duration * 60_000 > now);
    })
    .map((row) => {
      const offering = row.offering || {};
      const start = Date.parse(row.scheduled_at || "");
      const ongoing = Number.isFinite(start) && start <= now &&
        start + Number(row.duration_minutes || offering.duration_minutes || 0) * 60_000 > now;
      return {
        id: row.id,
        offeringId: row.offering_id,
        customerEmail: row.customer_email,
        title: offering.title || "Meeting",
        description: offering.summary || offering.long_description || "",
        meetingUrl: row.meeting_url || "",
        manageUrl: bookingManageUrl(row.payment_provider, row.payment_id),
        bookingUrl: offering.booking_url || "",
        scheduledAt: row.scheduled_at || null,
        durationMinutes: row.duration_minutes || offering.duration_minutes || null,
        sessionFormat: offering.session_format || null,
        notes: row.notes || "",
        status: ongoing ? "ongoing" : row.status || "pending",
        createdAt: row.created_at,
      };
    });

  const awaitingSchedule = unmatchedPurchases.map((purchase) => {
    const offering = purchase.offering || {};
    return {
      id: `purchase-${purchase.id}`,
      offeringId: purchase.offering_id,
      title: offering.title || "Meeting",
      description: offering.summary || offering.long_description || "",
      bookingUrl: offering.booking_url || "",
      meetingUrl: "",
      manageUrl: "",
      scheduledAt: null,
      durationMinutes: offering.duration_minutes || null,
      sessionFormat: offering.session_format || null,
      notes: "",
      status: "pending",
      createdAt: purchase.created_at,
    };
  });

  return [...activeBookings, ...awaitingSchedule].sort((a, b) =>
    Date.parse(a.scheduledAt || a.createdAt || 0) - Date.parse(b.scheduledAt || b.createdAt || 0),
  );
};
