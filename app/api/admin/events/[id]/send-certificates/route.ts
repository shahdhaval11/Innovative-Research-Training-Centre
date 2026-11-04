import { NextResponse, after } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getEventById } from "@/modules/admin/services/eventService";
import {
  getCertificateRecipients,
  sendCertificates,
} from "@/modules/admin/services/certificateService";

export async function POST(
  request: Request,
  ctx: RouteContext<"/api/admin/events/[id]/send-certificates">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const registrationIds: string[] = Array.isArray(body?.registrationIds)
    ? body.registrationIds.filter((id: unknown): id is string => typeof id === "string")
    : [];
  if (registrationIds.length === 0) {
    return NextResponse.json({ message: "Select at least one participant." }, { status: 400 });
  }

  const { id } = await ctx.params;
  const event = await getEventById(id);
  if (!event) {
    return NextResponse.json({ message: "Event / workshop not found." }, { status: 404 });
  }
  if (new Date(event.endAt).getTime() >= Date.now()) {
    return NextResponse.json(
      { message: "Certificates can only be sent after the event / workshop is completed." },
      { status: 400 },
    );
  }

  const recipients = await getCertificateRecipients(id, registrationIds);
  if (recipients.length === 0) {
    return NextResponse.json(
      { message: "None of the selected participants were found for this event / workshop." },
      { status: 400 },
    );
  }

  // Respond right away; the PDFs are generated and emailed after the response is sent.
  after(() => sendCertificates(event, recipients));

  return NextResponse.json(
    { message: "Certificates submitted.", recipients: recipients.length },
    { status: 202 },
  );
}
