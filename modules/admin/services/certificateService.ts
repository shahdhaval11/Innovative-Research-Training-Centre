import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { sendMail } from "@/lib/mailer";
import { EVENT_REGISTRATION_COLLECTION_NAME } from "@/modules/events/services/eventRegistrationService";
import { buildCertificatePdf } from "./certificatePdf";
import type { ManagedEvent } from "./eventService";

export type CertificateRecipient = { email: string; fullName: string };

const SEND_CONCURRENCY = 3;

// The selected registrations of one event, one entry per email address.
export async function getCertificateRecipients(
  eventId: string,
  registrationIds: string[],
): Promise<CertificateRecipient[]> {
  const ids = registrationIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  if (ids.length === 0) return [];

  const docs = await (
    await getDb()
  )
    .collection<{ email: string; fullName: string }>(EVENT_REGISTRATION_COLLECTION_NAME)
    .find({ _id: { $in: ids }, eventId }, { projection: { email: 1, fullName: 1 } })
    .toArray();

  const unique = new Map<string, CertificateRecipient>();
  for (const { email, fullName } of docs) {
    const key = email?.trim().toLowerCase();
    if (key && !unique.has(key))
      unique.set(key, { email: email.trim(), fullName: fullName.trim() });
  }
  return [...unique.values()];
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const IST_DATE = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

// Common template for every event / workshop certificate email.
export function buildCertificateEmail(event: ManagedEvent, fullName: string) {
  const type = event.type.toLowerCase();
  const date = IST_DATE.format(new Date(event.startAt));
  const subject = `Your certificate for ${event.title}`;

  const text = [
    `Dear ${fullName},`,
    "",
    `Thank you for participating in the ${type} "${event.title}" held on ${date}.`,
    "We are pleased to share your Certificate of Participation, attached to this email as a PDF.",
    "",
    "We look forward to seeing you at our future training initiatives.",
    "",
    "Regards,",
    "NanoNova Research and Training Centre",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;background:#f4f7f6;font-family:Arial,Helvetica,sans-serif;color:#1f2a37;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr><td style="background:#0e9d6e;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold;">NanoNova Research and Training Centre</td></tr>
        <tr><td style="padding:28px;">
          <p style="margin:0 0 14px;font-size:15px;">Dear ${escapeHtml(fullName)},</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">Thank you for participating in the ${type} <strong>${escapeHtml(event.title)}</strong>. We are pleased to share your Certificate of Participation.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ecfdf5;border-radius:8px;margin-bottom:24px;">
            <tr><td style="padding:16px 18px;font-size:14px;line-height:1.7;">
              <strong>${event.type}:</strong> ${escapeHtml(event.title)}<br>
              <strong>Date:</strong> ${date}<br>
              <strong>Attachment:</strong> Certificate of Participation (PDF)
            </td></tr>
          </table>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">Your certificate is attached to this email as a PDF. We look forward to seeing you at our future training initiatives.</p>
          <p style="margin:0;font-size:14px;">Regards,<br><strong>NanoNova Research and Training Centre</strong></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, html, text };
}

const fileSafe = (value: string) =>
  value.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "Participant";

// Runs in the background (see the route's `after`); one failed address never stops the rest.
export async function sendCertificates(
  event: ManagedEvent,
  recipients: CertificateRecipient[],
): Promise<void> {
  let sent = 0;
  const failed: string[] = [];
  const queue = [...recipients];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        const pdf = await buildCertificatePdf({
          type: event.type,
          eventTitle: event.title,
          eventDate: event.startAt,
          participantName: next.fullName,
        });
        await sendMail({
          to: next.email,
          ...buildCertificateEmail(event, next.fullName),
          attachments: [
            {
              filename: `Certificate - ${fileSafe(next.fullName)}.pdf`,
              content: pdf,
              contentType: "application/pdf",
            },
          ],
        });
        sent++;
      } catch (err) {
        failed.push(next.email);
        console.error(`Certificate email to ${next.email} failed:`, err);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(SEND_CONCURRENCY, queue.length) }, worker));
  console.log(
    `Certificates for "${event.title}": ${sent} sent, ${failed.length} failed${failed.length ? ` (${failed.join(", ")})` : ""}.`,
  );
}
