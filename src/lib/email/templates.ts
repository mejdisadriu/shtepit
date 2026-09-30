/**
 * Plain, legible transactional email. No images, no tracking, no gradients —
 * these need to survive every mail client and land out of spam folders.
 */
import type { Mail } from "./mailer";

function layout(heading: string, body: string, action?: { label: string; url: string }) {
  const button = action
    ? `<p style="margin:32px 0">
         <a href="${action.url}"
            style="background:#0f2e26;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">
           ${action.label}
         </a>
       </p>
       <p style="color:#6b7280;font-size:13px;line-height:1.6">
         If the button does not work, paste this into your browser:<br />
         <span style="color:#374151;word-break:break-all">${action.url}</span>
       </p>`
    : "";

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f6f6f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:12px;padding:32px">
      <p style="margin:0 0 24px;font-weight:700;letter-spacing:0.12em;font-size:12px;color:#0f2e26">Shtëpit</p>
      <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#111827">${heading}</h1>
      <div style="font-size:15px;line-height:1.65;color:#374151">${body}</div>
      ${button}
    </div>
  </body>
</html>`;
}

export function verificationEmail(url: string): Omit<Mail, "to"> {
  return {
    subject: "Verify your Shtëpit email address",
    text: `Confirm your email address to finish setting up your Shtëpit account.\n\n${url}\n\nThis link expires in one hour. If you did not sign up, ignore this message.`,
    html: layout(
      "Confirm your email address",
      "<p>Confirm your email address to finish setting up your Shtëpit account. This link expires in one hour.</p>",
      { label: "Verify email", url },
    ),
  };
}

export function passwordResetEmail(url: string): Omit<Mail, "to"> {
  return {
    subject: "Reset your Shtëpit password",
    text: `Use the link below to choose a new password.\n\n${url}\n\nThis link expires in one hour. If you did not request a reset, you can ignore this message and your password will stay the same.`,
    html: layout(
      "Reset your password",
      "<p>Use the button below to choose a new password. This link expires in one hour.</p><p>If you did not request a reset, ignore this message and your password will stay the same.</p>",
      { label: "Choose a new password", url },
    ),
  };
}

export function invitationEmail(params: {
  organizationName: string;
  inviterName: string;
  roleLabel: string;
  url: string;
}): Omit<Mail, "to"> {
  const { organizationName, inviterName, roleLabel, url } = params;
  return {
    subject: `${inviterName} invited you to ${organizationName} on Shtëpit`,
    text: `${inviterName} invited you to join ${organizationName} on Shtëpit as ${roleLabel}.\n\n${url}\n\nIf you were not expecting this, you can ignore it.`,
    html: layout(
      `Join ${organizationName}`,
      `<p><strong>${inviterName}</strong> invited you to join <strong>${organizationName}</strong> on Shtëpit as <strong>${roleLabel}</strong>.</p>`,
      { label: "Accept invitation", url },
    ),
  };
}

export function guestListingConfirmEmail(url: string, title: string): Omit<Mail, "to"> {
  return {
    subject: "Confirm your Shtëpit private listing",
    text: [
      `Confirm your private listing "${title}" to publish it on Shtëpit.`,
      "",
      url,
      "",
      "This link expires in 7 days. If you did not submit a listing, ignore this email.",
    ].join("\n"),
    html: layout(
      "Confirm your private listing",
      `<p>Confirm <strong>${title}</strong> to publish it on Shtëpit as a private seller listing. No account required.</p><p>This link expires in 7 days.</p>`,
      { label: "Publish listing", url },
    ),
  };
}

export function guestListingPublishedEmail(params: {
  title: string;
  listingUrl: string;
  manageUrl: string;
}): Omit<Mail, "to"> {
  const { title, listingUrl, manageUrl } = params;
  return {
    subject: "Your Shtëpit listing is live",
    text: [
      `Your private listing "${title}" is now live on Shtëpit.`,
      "",
      `View listing: ${listingUrl}`,
      `Manage / remove: ${manageUrl}`,
      "",
      "Keep this email — the manage link is how you remove the listing without an account.",
    ].join("\n"),
    html: layout(
      "Your listing is live",
      `<p><strong>${title}</strong> is now published on Shtëpit as a private listing.</p><p><a href="${listingUrl}">View listing</a></p><p>Use the manage link below to remove it later — no account needed.</p>`,
      { label: "Manage listing", url: manageUrl },
    ),
  };
}
