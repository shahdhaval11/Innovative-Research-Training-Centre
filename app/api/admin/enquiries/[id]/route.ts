import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { deleteEnquiries, markEnquiryAsSeen } from "@/modules/admin/services/enquiryService";

export async function PATCH(
  _request: Request,
  ctx: RouteContext<"/api/admin/enquiries/[id]">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const enquiry = await markEnquiryAsSeen(id);

  if (!enquiry) {
    return NextResponse.json({ message: "Enquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ enquiry });
}

// DELETE /api/admin/enquiries/:id
export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/admin/enquiries/[id]">,
) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const deleted = await deleteEnquiries([id]);

  if (deleted === 0) {
    return NextResponse.json({ message: "Enquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ deletedCount: deleted });
}
