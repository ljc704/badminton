import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const row = db
    .prepare(
      `
      SELECT p.id, p.is_paid
      FROM participants p
      JOIN matches m ON m.id = p.match_id
      WHERE p.id = ? AND m.user_id = ?
      `
    )
    .get(id, user.id) as { id: string; is_paid: number } | undefined;

  if (!row) {
    return NextResponse.json({ error: "找不到該位球友紀錄" }, { status: 404 });
  }

  const body = await request.json();
  const nextPaid = typeof body.isPaid === "boolean" ? body.isPaid : !Boolean(row.is_paid);
  const paidAt = nextPaid ? new Date().toISOString() : null;

  db.prepare("UPDATE participants SET is_paid = ?, paid_at = ? WHERE id = ?").run(
    nextPaid ? 1 : 0,
    paidAt,
    id
  );

  return NextResponse.json({
    id,
    isPaid: nextPaid,
    paidAt,
  });
}
