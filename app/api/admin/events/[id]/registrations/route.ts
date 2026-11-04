import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { getEventRegistrationsByEvent } from "@/modules/admin/services/eventRegistrationService";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/admin/events/[id]/registrations">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const registrations = await getEventRegistrationsByEvent(id);
  return NextResponse.json({ registrations });
}
