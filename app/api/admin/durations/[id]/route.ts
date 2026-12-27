import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import {
  deleteDuration,
  parseDurationInput,
  updateDuration,
} from "@/modules/admin/services/durationService";
import { countInternshipsByDuration } from "@/modules/admin/services/internshipService";

// PUT /api/admin/durations/:id  body: { duration, amount }
// Internships look their duration up by id, so the change shows on every internship using it.
export async function PUT(request: Request, ctx: RouteContext<"/api/admin/durations/[id]">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const parsed = parseDurationInput(await request.json().catch(() => null));
  if ("error" in parsed) {
    return NextResponse.json({ message: parsed.error }, { status: 400 });
  }

  const { id } = await ctx.params;
  try {
    const duration = await updateDuration(id, parsed.data);
    if (!duration) {
      return NextResponse.json({ message: "Duration not found." }, { status: 404 });
    }
    const counts = await countInternshipsByDuration([duration.id]);
    return NextResponse.json({
      duration: { ...duration, internshipCount: counts.get(duration.id) ?? 0 },
    });
  } catch (error) {
    console.error("Failed to update duration:", error);
    return NextResponse.json({ message: "Failed to update duration." }, { status: 500 });
  }
}

// DELETE /api/admin/durations/:id
// Refused while an internship still uses it: that phase would lose its duration and fee.
export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/durations/[id]">) {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const inUse = (await countInternshipsByDuration([id])).get(id) ?? 0;
  if (inUse > 0) {
    return NextResponse.json(
      {
        message: `This duration is used by ${inUse} internship${inUse === 1 ? "" : "s"}. Remove this path from those internships first, then delete it.`,
      },
      { status: 409 },
    );
  }

  try {
    if (!(await deleteDuration(id))) {
      return NextResponse.json({ message: "Duration not found." }, { status: 404 });
    }
    return NextResponse.json({ id });
  } catch (error) {
    console.error("Failed to delete duration:", error);
    return NextResponse.json({ message: "Failed to delete duration." }, { status: 500 });
  }
}
