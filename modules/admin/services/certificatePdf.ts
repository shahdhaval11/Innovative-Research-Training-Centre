import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, LineCapStyle, rgb, type PDFFont } from "pdf-lib";
import {
  CERTIFICATE_HEIGHT as H,
  CERTIFICATE_ORGANISER,
  CERTIFICATE_WIDTH as W,
  certificateDateParts,
  type CertificateData,
} from "./certificateTemplate";

// Same artwork and coordinates as buildCertificateHtml (certificateTemplate.ts), in pixels with the
// origin at the top-left; the PDF page is W x H points and y is flipped when drawing.

const NAVY = rgb(0x14 / 255, 0x24 / 255, 0x6b / 255);
const WHITE = rgb(1, 1, 1);
const LIME = rgb(0xb8 / 255, 0xf0 / 255, 0x3c / 255);
const BRAND_NAVY = rgb(0x0b / 255, 0x1b / 255, 0x33 / 255);
const BRAND_GREEN = rgb(0x0e / 255, 0x9d / 255, 0x6e / 255);
const BRAND_MUTED = rgb(0x3f / 255, 0x5c / 255, 0x8a / 255);
const BRAND_TINT = rgb(0xec / 255, 0xfd / 255, 0xf5 / 255);

// lucide "Dna" icon, 24x24 grid (same icon as the website logo).
const DNA_PATHS = [
  "m10 16 1.5 1.5",
  "m14 8-1.5-1.5",
  "M15 2c-1.798 1.998-2.518 3.995-2.807 5.993",
  "m16.5 10.5 1 1",
  "m17 6-2.891-2.891",
  "M2 15c6.667-6 13.333 0 20-6",
  "m20 9 .891.891",
  "M3.109 14.109 4 15",
  "m6.5 12.5 1 1",
  "m7 18 2.891 2.891",
  "M9 22c1.798-1.998 2.518-3.995 2.807-5.993",
];

let templateJpg: Promise<Buffer> | null = null;
const loadTemplate = () =>
  (templateJpg ??= readFile(path.join(process.cwd(), "public", "certificate", "template.jpg")));

type Run = { text: string; font: PDFFont; color?: ReturnType<typeof rgb>; sup?: boolean };

// Standard PDF fonts only cover WinAnsi; swap anything else for "?" instead of failing the send.
function safe(text: string, font: PDFFont): string {
  return [...text]
    .map((ch) => {
      try {
        font.encodeText(ch);
        return ch;
      } catch {
        return "?";
      }
    })
    .join("");
}

export async function buildCertificatePdf(data: CertificateData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Certificate - ${data.participantName}`);
  pdf.setAuthor("NanoNova Research and Training Centre");
  const page = pdf.addPage([W, H]);

  const [sans, sansBold, serifItalic, serifBoldItalic] = await Promise.all([
    pdf.embedFont(StandardFonts.Helvetica),
    pdf.embedFont(StandardFonts.HelveticaBold),
    pdf.embedFont(StandardFonts.TimesRomanItalic),
    pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
  ]);

  const background = await pdf.embedJpg(await loadTemplate());
  page.drawImage(background, { x: 0, y: 0, width: W, height: H });

  // Small gap before a superscript so italic digits do not touch it.
  const gap = (r: Run, size: number) => (r.sup ? size * 0.06 : 0);
  const widthOf = (runs: Run[], size: number) =>
    runs.reduce(
      (sum, r) => sum + gap(r, size) + r.font.widthOfTextAtSize(r.text, r.sup ? size * 0.6 : size),
      0,
    );

  // Draws runs on one line, centred on cx, with `baseline` measured from the top of the page.
  function drawLine(runs: Run[], cx: number, baseline: number, size: number) {
    let x = cx - widthOf(runs, size) / 2;
    for (const r of runs) {
      const s = r.sup ? size * 0.6 : size;
      x += gap(r, size);
      page.drawText(r.text, {
        x,
        y: H - baseline + (r.sup ? size * 0.38 : 0),
        size: s,
        font: r.font,
        color: r.color ?? NAVY,
      });
      x += r.font.widthOfTextAtSize(r.text, s);
    }
  }

  // Largest size <= max (and >= min) at which every line fits in `boxWidth`.
  const fitSize = (lines: Run[][], max: number, min: number, boxWidth: number) => {
    const widest = Math.max(...lines.map((l) => widthOf(l, 1)));
    return Math.max(min, Math.min(max, boxWidth / widest));
  };

  const type = data.type;
  const title = safe(data.eventTitle, serifBoldItalic);

  // Logo (website logo: DNA mark, "NanoNova", subtitle).
  const lx = 165;
  const ly = 28;
  const box = 124;
  const r = 30;
  page.drawSvgPath(
    `M${r} 0H${box - r}a${r} ${r} 0 0 1 ${r} ${r}V${box - r}a${r} ${r} 0 0 1 -${r} ${r}H${r}a${r} ${r} 0 0 1 -${r} -${r}V${r}a${r} ${r} 0 0 1 ${r} -${r}Z`,
    { x: lx, y: H - ly, color: BRAND_TINT },
  );
  const iconScale = 70 / 24;
  const iconX = lx + (box - 70) / 2;
  const iconY = ly + (box - 70) / 2;
  for (const d of DNA_PATHS) {
    page.drawSvgPath(d, {
      x: iconX,
      y: H - iconY,
      scale: iconScale,
      borderColor: BRAND_GREEN,
      borderWidth: 2,
      borderLineCap: LineCapStyle.Round,
    });
  }
  const textX = lx + box + 26;
  page.drawText("Nano", { x: textX, y: H - 98, size: 84, font: sansBold, color: BRAND_NAVY });
  page.drawText("Nova", {
    x: textX + sansBold.widthOfTextAtSize("Nano", 84),
    y: H - 98,
    size: 84,
    font: sansBold,
    color: BRAND_GREEN,
  });
  page.drawText("Research and Training Centre", {
    x: textX + 2,
    y: H - 145,
    size: 29,
    font: sans,
    color: BRAND_MUTED,
  });

  // "Workshop on" tag.
  drawLine([{ text: `${type} on`, font: sansBold, color: WHITE }], 645, 243, 38);

  // Banner title: the last two words are highlighted.
  const words = safe(data.eventTitle, sansBold).trim().split(/\s+/);
  const split = Math.max(0, words.length - 2);
  const bannerRuns: Run[] = [
    ...(split
      ? [{ text: `${words.slice(0, split).join(" ")}  `, font: sansBold, color: WHITE }]
      : []),
    { text: words.slice(split).join(" "), font: sansBold, color: LIME },
  ];
  drawLine(bannerRuns, 608, 299.5 + 16, fitSize([bannerRuns], 46, 24, 1040));

  // Participant name, on the "Mr. / Ms." line.
  const nameRuns: Run[] = [
    { text: safe(data.participantName, serifBoldItalic), font: serifBoldItalic },
  ];
  drawLine(nameRuns, 850, 559, fitSize([nameRuns], 44, 26, 1080));

  // Paragraph.
  const { day, suffix, month, year } = certificateDateParts(data.eventDate);
  const line1: Run[] = [
    { text: `has actively participated in the ${type} on “`, font: serifItalic },
    { text: title, font: serifBoldItalic },
    { text: "” organised", font: serifItalic },
  ];
  const line2: Run[] = [
    { text: `by ${CERTIFICATE_ORGANISER} on ${day}`, font: serifItalic },
    { text: suffix, font: serifItalic, sup: true },
    { text: ` ${month} ${year}.`, font: serifItalic },
  ];
  const bodySize = fitSize([line1, line2], 28, 20, 1380);
  drawLine(line1, 770, 617 + bodySize * 0.3, bodySize);
  drawLine(line2, 770, 663 + bodySize * 0.3, bodySize);

  return pdf.save();
}
