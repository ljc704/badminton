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

  const match = db
    .prepare("SELECT id FROM matches WHERE id = ? AND user_id = ?")
    .get(id, user.id);

  if (!match) {
    return NextResponse.json({ error: "找不到該筆開團紀錄" }, { status: 404 });
  }

  const body = await request.json();
  if (body.action === "mark_all_paid") {
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE participants SET is_paid = 1, paid_at = COALESCE(paid_at, ?) WHERE match_id = ?"
    ).run(now, id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "不支援的操作" }, { status: 400 });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const result = db
    .prepare("DELETE FROM matches WHERE id = ? AND user_id = ?")
    .run(id, user.id);

  if (Number(result.changes) === 0) {
    return NextResponse.json({ error: "找不到該筆開團紀錄" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
