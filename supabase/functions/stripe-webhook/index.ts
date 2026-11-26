import Stripe from "npm:stripe@^14.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ponytail: APP_ENV=prod → live keys; anything else → test keys
const isProd = Deno.env.get("APP_ENV") === "prod";

const stripe = new Stripe(
  (isProd
    ? Deno.env.get("STRIPE_SECRET_KEY_PROD")
    : Deno.env.get("STRIPE_SECRET_KEY_TEST") ?? Deno.env.get("STRIPE_SECRET_KEY")
  ) || "",
  { apiVersion: "2023-10-16", httpClient: Stripe.createFetchHttpClient() },
);

const getAdminClient = () => {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !serviceRoleKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  return createClient(url, serviceRoleKey, {  
    auth: { persistSession: false },
  });
};

Deno.serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = isProd
    ? Deno.env.get("STRIPE_WEBHOOK_SECRET_PROD")
    : Deno.env.get("STRIPE_WEBHOOK_SECRET_TEST") ?? Deno.env.get("STRIPE_WEBHOOK_SECRET");

  if (!signature || !webhookSecret) {
    return new Response("Webhook secret or signature missing", { status: 400 });
  }

  let event;
  try {
    const bodyText = await req.text();
    event = await stripe.webhooks.constructEventAsync(bodyText, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown signature verification error.";
    console.error("Stripe webhook signature verification failed:", message);
    return new Response(`Webhook Error: ${message}`, { status: 400 });
  }

  const checkoutEvents = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.async_payment_failed",
  ]);
  if (!checkoutEvents.has(event.type)) {
    return new Response("Webhook received", { status: 200 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (event.type === "checkout.session.async_payment_failed") {
    console.info("Stripe asynchronous payment failed; fulfillment skipped.", { sessionId: session.id });
    return new Response("Payment failed; fulfillment skipped", { status: 200 });
  }

  if (session.payment_status !== "paid") {
    console.info("Stripe checkout is not paid; fulfillment skipped.", {
      sessionId: session.id,
      paymentStatus: session.payment_status,
      eventType: event.type,
    });
    return new Response("Payment not settled; fulfillment skipped", { status: 200 });
  }

  {
    const metadata = session.metadata || {};
    
    const productId = metadata.productId || metadata.offering_id;
    if (!productId) {
      console.log("No productId in metadata, skipping fulfillment.");
      return new Response("Skipped: no productId", { status: 200 });
    }

    const email = session.customer_email || session.customer_details?.email;
    if (!email) {
      console.log("No email found in session, skipping fulfillment.");
      return new Response("Skipped: no email", { status: 200 });
    }

    // Call our existing fulfillment logic! 
    // We can do this securely by constructing the payload and invoking `course-access-fulfill` locally via the Supabase client
    // OR we can just hit the Supabase function URL.
    try {
      const supabase = getAdminClient();
      const fulfillmentSecret = Deno.env.get("FULFILLMENT_SECRET");
      if (!fulfillmentSecret) {
        throw new Error("Missing FULFILLMENT_SECRET for internal fulfillment invocation.");
      }
      console.log(`Triggering fulfillment for ${email} / product: ${productId}`);
      
      const { error } = await supabase.functions.invoke("course-access-fulfill", {
        headers: {
          Authorization: `Bearer ${fulfillmentSecret}`,
        },
        body: {
          productId,
          email,
          userId: null, // Note: if we need userId, we might need it in metadata
          stripeSessionId: session.id,
          provider: "stripe",
          amount: session.amount_total,
          currency: session.currency,
          packageId: metadata.packageId || null,
          country: metadata.country || session.customer_details?.address?.country || null,
          customerName: session.customer_details?.name || `${metadata.firstName || ""} ${metadata.lastName || ""}`.trim() || null,
        },
      });
      
      if (error) {
        console.error("Fulfillment function error:", error);
        return new Response("Fulfillment invocation failed", { status: 500 });
      }

      console.log("Fulfillment triggered successfully.");
    } catch (err) {
      console.error("Failed to call fulfillment function", err);
      return new Response("Internal Fulfillment Error", { status: 500 });
    }
  }

  return new Response("Webhook received", { status: 200 });
});
