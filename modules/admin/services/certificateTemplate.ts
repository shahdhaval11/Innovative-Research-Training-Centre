// Certificate of Participation. Pure string template (no browser / server imports) so the same
// HTML is previewed in the admin UI. The emailed PDF is drawn by certificatePdf.ts at the same
// coordinates, so change both together.
//
// The design is public/certificate/template.jpg: the approved artwork with the text that changes
// per certificate (logo, workshop type, title, name, paragraph) blanked out. Those bits are drawn
// on top as live text at the artwork's own pixel coordinates.

export type CertificateData = {
  type: "Event" | "Workshop";
  eventTitle: string;
  eventDate: string; // ISO; the event's start date
  participantName: string;
  // Absolute URL of the /certificate folder when rendered outside the site (iframe srcDoc, PDF).
  assetBaseUrl?: string;
};

export const CERTIFICATE_WIDTH = 1536;
export const CERTIFICATE_HEIGHT = 1024;

export const CERTIFICATE_ORGANISER = "NanoNova Research & Training Centre, Surat";

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const IST_PART = (options: Intl.DateTimeFormatOptions, date: Date) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    ...options,
  }).format(date);

function ordinal(day: number): string {
  if (day % 100 >= 11 && day % 100 <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[day % 10] ?? "th";
}

// Day / suffix / month / year of the event date in IST (also used by the PDF).
export function certificateDateParts(iso: string) {
  const date = new Date(iso);
  const day = Number(IST_PART({ day: "numeric" }, date));
  return {
    day,
    suffix: ordinal(day),
    month: IST_PART({ month: "long" }, date),
    year: IST_PART({ year: "numeric" }, date),
  };
}

// "31<sup>st</sup> October 2026"
function formatDate(iso: string): string {
  const { day, suffix, month, year } = certificateDateParts(iso);
  return `${day}<sup>${suffix}</sup> ${month} ${year}`;
}

// Title on the blue banner: the last two words are highlighted, as in the design.
function bannerTitle(title: string): string {
  const words = title.trim().split(/\s+/);
  const split = Math.max(0, words.length - 2);
  const head = escapeHtml(words.slice(0, split).join(" "));
  const tail = escapeHtml(words.slice(split).join(" "));
  return head ? `${head} <span class="hl">${tail}</span>` : `<span class="hl">${tail}</span>`;
}

// Shrinks long text so it stays inside its box: width ≈ chars × size × em.
const fit = (max: number, min: number, boxWidth: number, chars: number, em: number) =>
  Math.round(Math.max(min, Math.min(max, boxWidth / (Math.max(chars, 1) * em))));

export function buildCertificateHtml({
  type,
  eventTitle,
  eventDate,
  participantName,
  assetBaseUrl = "/certificate",
}: CertificateData): string {
  const title = escapeHtml(eventTitle);
  const name = escapeHtml(participantName);
  const dateHtml = formatDate(eventDate);

  const bannerSize = fit(46, 24, 1040, eventTitle.length, 0.5);
  const nameSize = fit(44, 26, 1080, participantName.length, 0.56);
  // First paragraph line is the longest: intro text + title.
  const bodySize = fit(28, 20, 1380, eventTitle.length + 62, 0.46);

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Certificate - ${name}</title>
<style>
  @page { size: ${CERTIFICATE_WIDTH}px ${CERTIFICATE_HEIGHT}px; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${CERTIFICATE_WIDTH}px; height: ${CERTIFICATE_HEIGHT}px; overflow: hidden; }
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .cert { position: relative; width: ${CERTIFICATE_WIDTH}px; height: ${CERTIFICATE_HEIGHT}px; overflow: hidden;
    background: #f4f9ff url("${escapeHtml(assetBaseUrl)}/template.jpg") 0 0 / 100% 100% no-repeat; color: #14246b; }
  .abs { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; white-space: nowrap; }
  sup { font-size: .6em; line-height: 0; }

  .logo { position: absolute; left: 165px; top: 28px; display: flex; align-items: center; gap: 26px; }
  .logo .mark { width: 124px; height: 124px; border-radius: 30px; background: #ecfdf5; display: flex; align-items: center; justify-content: center; }
  .logo .mark svg { width: 70px; height: 70px; stroke: #0e9d6e; }
  .logo .nano { font: 800 84px/1 Arial, Helvetica, sans-serif; letter-spacing: -2px; color: #0b1b33; }
  .logo .nano span { color: #0e9d6e; }
  .logo .sub { margin-top: 8px; font: 500 29px/1 Arial, Helvetica, sans-serif; letter-spacing: .5px; color: #3f5c8a; }
  .tag { left: 505px; width: 280px; top: 205px; height: 50px; color: #fff; font: 700 38px/1 Arial, Helvetica, sans-serif; }
  .banner { left: 78px; width: 1060px; top: 262px; height: 74px; color: #fff; font: 700 ${bannerSize}px/1 Arial, Helvetica, sans-serif; }
  .banner .hl { color: #b8f03c; margin-left: .25em; }
  .name { left: 285px; width: 1130px; top: 508px; height: 56px; align-items: flex-end;
    font: italic 700 ${nameSize}px/1 Georgia, "Times New Roman", serif; }
  .body { left: 70px; width: 1400px; top: 594px; height: 92px; font: italic ${bodySize}px/1.65 Georgia, "Times New Roman", serif; }
  .body strong { font-weight: 700; }
</style></head>
<body>
<div class="cert">
  <div class="logo">
    <div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 16 1.5 1.5"/><path d="m14 8-1.5-1.5"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m16.5 10.5 1 1"/><path d="m17 6-2.891-2.891"/><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="m20 9 .891.891"/><path d="M3.109 14.109 4 15"/><path d="m6.5 12.5 1 1"/><path d="m7 18 2.891 2.891"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/></svg></div>
    <div><div class="nano">Nano<span>Nova</span></div><div class="sub">Research and Training Centre</div></div>
  </div>
  <div class="abs tag">${escapeHtml(type)} on</div>
  <div class="abs banner">${bannerTitle(eventTitle)}</div>
  <div class="abs name">${name}</div>
  <div class="abs body"><span>has actively participated in the ${escapeHtml(type)} on &ldquo;<strong>${title}</strong>&rdquo; organised<br>by ${CERTIFICATE_ORGANISER} on ${dateHtml}.</span></div>
</div>
</body></html>`;
}
