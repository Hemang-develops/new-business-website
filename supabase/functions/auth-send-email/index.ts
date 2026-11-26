import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { emailButton, emailText, loadEmailPalette, renderBrandedEmail } from "../_shared/email-template.ts";

type AuthEmailPayload = {
  user: { email?: string; new_email?: string };
  email_data: {
    token?: string;
    token_hash?: string;
    token_new?: string;
    token_hash_new?: string;
    redirect_to?: string;
    email_action_type: string;
    site_url?: string;
  };
};

const response = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json" },
});

const actionDetails: Record<string, { subject: string; title: string; label: string; action: string }> = {
  signup: { subject: "Confirm your email", title: "Welcome", label: "Account confirmation", action: "Confirm email" },
  invite: { subject: "You are invited", title: "Your invitation is ready", label: "Account invitation", action: "Accept invitation" },
  magiclink: { subject: "Your sign-in link", title: "Sign in to your account", label: "Sign-in link", action: "Sign in" },
  recovery: { subject: "Reset your password", title: "Choose a new password", label: "Password reset", action: "Reset password" },
  email_change: { subject: "Confirm your email change", title: "Confirm your new email", label: "Email change", action: "Confirm email change" },
  reauthentication: { subject: "Verify your identity", title: "Your verification code", label: "Security check", action: "Verify identity" },
};

const send = async (to: string, subject: string, html: string) => {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!apiKey || !from) throw new Error("Auth email delivery requires RESEND_API_KEY and EMAIL_FROM.");
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!result.ok) throw new Error(`Resend auth email failed (${result.status}): ${await result.text()}`);
};

Deno.serve(async (request) => {
  if (request.method !== "POST") return response(405, { error: "Method not allowed." });

  const secret = Deno.env.get("SEND_EMAIL_HOOK_SECRET")?.replace(/^v1,whsec_/, "");
  if (!secret) return response(500, { error: "Auth email hook is not configured." });

  let payload: AuthEmailPayload;
  try {
    const rawBody = await request.text();
    payload = new Webhook(secret).verify(rawBody, Object.fromEntries(request.headers)) as AuthEmailPayload;
  } catch (error) {
    console.error("[auth-send-email] hook signature verification failed:", error);
    return response(401, { error: { http_code: 401, message: "Invalid auth hook signature." } });
  }

  try {
    const { user, email_data: emailData } = payload;
    const details = actionDetails[emailData.email_action_type];
    if (!details) return response(400, { error: { http_code: 400, message: `Unsupported auth email action: ${emailData.email_action_type}` } });

    const urlFor = (tokenHash: string) => {
      if (!tokenHash || !emailData.site_url) return "";
      const url = new URL("/auth/v1/verify", emailData.site_url);
      url.searchParams.set("token", tokenHash);
      url.searchParams.set("type", emailData.email_action_type);
      if (emailData.redirect_to) url.searchParams.set("redirect_to", emailData.redirect_to);
      return url.toString();
    };

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) throw new Error("Auth email hook requires Supabase service credentials.");
    const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
    const palette = await loadEmailPalette(supabase);
    const deliveries = emailData.email_action_type === "email_change" && user.email && user.new_email && emailData.token_hash_new && emailData.token_hash
      ? [
          { to: user.email, token: emailData.token, hash: emailData.token_hash_new },
          { to: user.new_email, token: emailData.token_new, hash: emailData.token_hash },
        ]
      : [{ to: user.new_email || user.email, token: emailData.token, hash: emailData.token_hash || emailData.token_hash_new }];

    for (const delivery of deliveries) {
      if (!delivery.to) throw new Error("Auth email recipient is missing.");
      const link = urlFor(delivery.hash || "");
      const contentHtml = link
        ? `<p>Use the secure link below to continue. If you did not request this, you can ignore this email.</p>${emailButton(link, details.action, palette)}${delivery.token ? `<p style="color:${palette.muted};font-size:13px;">Or enter this one-time code: <strong>${emailText(delivery.token)}</strong></p>` : ""}`
        : `<p>Use this one-time code to continue: <strong>${emailText(delivery.token || "")}</strong></p>`;
      await send(delivery.to, details.subject, renderBrandedEmail({
        title: details.title,
        previewText: details.subject,
        label: details.label,
        contentHtml,
        palette,
      }));
    }

    return response(200, {});
  } catch (error) {
    console.error("[auth-send-email] delivery failed:", error);
    return response(500, { error: { http_code: 500, message: "Auth email delivery failed." } });
  }
});
