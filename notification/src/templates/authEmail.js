const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function formatEmailTimestamp(timestamp) {
  const parsed = timestamp ? new Date(timestamp) : new Date();
  const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const formatted = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(date);

  return `${formatted} UTC`;
}

const ACTION_TEMPLATES = {
  google_login: {
    subject: "A new sign-in to your Orvyn account",
    badge: "SECURITY NOTICE",
    heading: "New Google sign-in detected",
    activityLabel: "Google Sign-In",
    lead: "We noticed a successful sign-in to your Orvyn account using Google.",
    body: "Your workspace is ready whenever you are.",
    securityNote:
      "If this wasn't you, please secure your Google account and review your recent account activity.",
  },
};

function getTemplateConfig(action) {
  if (action && ACTION_TEMPLATES[action]) {
    return ACTION_TEMPLATES[action];
  }

  const normalizedAction = typeof action === "string" && action.trim()
    ? action.trim().replace(/_/g, " ")
    : "Account activity";

  return {
    subject: `Orvyn account activity: ${normalizedAction}`,
    badge: "ACCOUNT NOTICE",
    heading: "Recent account activity",
    activityLabel: normalizedAction,
    lead: "We recorded a recent authentication event on your Orvyn account.",
    body: "Your workspace remains ready whenever you are.",
    securityNote:
      "If you do not recognize this activity, please review and secure your connected Google account.",
  };
}

/**
 * Builds branded HTML and plain-text email content for authentication events.
 * Never exposes internal database IDs or fabricated device/IP/location metadata.
 */
export function buildAuthNotificationEmail({
  action,
  email,
  name,
  timestamp,
} = {}) {
  const config = getTemplateConfig(action);
  const safeName = typeof name === "string" ? name.trim() : "";
  const safeEmail = typeof email === "string" && email.trim() ? email.trim() : "Not provided";
  const formattedTime = formatEmailTimestamp(timestamp);
  const greeting = safeName ? `Hello ${safeName},` : "Hello,";

  const escapedGreeting = escapeHtml(greeting);
  const escapedEmail = escapeHtml(safeEmail);
  const escapedTime = escapeHtml(formattedTime);
  const escapedActivity = escapeHtml(config.activityLabel);
  const escapedHeading = escapeHtml(config.heading);
  const escapedBadge = escapeHtml(config.badge);
  const escapedLead = escapeHtml(config.lead);
  const escapedBody = escapeHtml(config.body);
  const escapedSecurity = escapeHtml(config.securityNote);

  const text = [
    "ORVYN — Your Smart AI Workspace",
    "",
    greeting,
    "",
    config.lead,
    "",
    config.body,
    "",
    `Activity: ${config.activityLabel}`,
    `Account: ${safeEmail}`,
    `Time: ${formattedTime}`,
    "",
    config.securityNote,
    "",
    "---",
    "Orvyn AI • Your Smart AI Workspace",
    "http://www.orvynai.dpdns.org/",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="supported-color-schemes" content="dark" />
    <title>${escapeHtml(config.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#0a0b0e;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapedLead}
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0a0b0e;width:100%;margin:0;padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background-color:#121318;border:1px solid #242733;border-radius:10px;overflow:hidden;">
            <!-- Restrained mint-teal top hairline -->
            <tr>
              <td style="height:3px;background-color:#2dd4bf;font-size:0;line-height:0;">&nbsp;</td>
            </tr>

            <!-- Header -->
            <tr>
              <td style="padding:24px 28px 18px 28px;border-bottom:1px solid #1c1e28;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left" valign="middle">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td valign="middle" style="width:28px;height:28px;background-color:#1a1c24;border:1px solid #242733;border-radius:6px;text-align:center;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:13px;font-weight:700;color:#2dd4bf;line-height:28px;">
                            O
                          </td>
                          <td valign="middle" style="padding-left:10px;">
                            <div style="font-size:13px;font-weight:700;letter-spacing:0.14em;color:#f8fafc;line-height:1.2;">
                              ORVYN
                            </div>
                            <div style="font-size:11px;color:#64748b;line-height:1.2;margin-top:2px;">
                              Your Smart AI Workspace
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block;padding:4px 8px;background-color:#161820;border:1px solid #242733;border-radius:4px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:10px;font-weight:600;letter-spacing:0.06em;color:#2dd4bf;">
                        ${escapedBadge}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:26px 28px 24px 28px;">
                <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.3;font-weight:600;color:#f8fafc;letter-spacing:-0.01em;">
                  ${escapedHeading}
                </h1>

                <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#e2e8f0;">
                  ${escapedGreeting}
                </p>

                <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#94a3b8;">
                  ${escapedLead}
                </p>

                <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:#94a3b8;">
                  ${escapedBody}
                </p>

                <!-- Event Summary Card -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0d0e12;border:1px solid #242733;border-radius:8px;">
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #1c1e28;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;width:110px;">
                            Activity
                          </td>
                          <td align="right" style="font-size:13px;font-weight:500;color:#2dd4bf;">
                            ${escapedActivity}
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #1c1e28;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;width:110px;">
                            Account
                          </td>
                          <td align="right" style="font-size:13px;color:#f8fafc;word-break:break-word;">
                            ${escapedEmail}
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;width:110px;">
                            Time
                          </td>
                          <td align="right" style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:12px;color:#cbd5e1;">
                            ${escapedTime}
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Security Reminder -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;background-color:#161820;border:1px solid #242733;border-radius:8px;">
                  <tr>
                    <td style="padding:14px 16px;font-size:12px;line-height:1.55;color:#94a3b8;">
                      ${escapedSecurity}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:16px 28px;border-top:1px solid #1c1e28;background-color:#0f1015;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="font-size:11px;line-height:1.5;color:#64748b;">
                      ORVYN &bull; Your Smart AI Workspace
                    </td>
                    <td align="right" style="font-size:11px;line-height:1.5;">
                      <a href="http://www.orvynai.dpdns.org/" style="color:#94a3b8;text-decoration:none;">orvynai.dpdns.org</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject: config.subject,
    text,
    html,
  };
}
