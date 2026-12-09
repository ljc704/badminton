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

  const lobby = db
    .prepare("SELECT id, host_user_id FROM lobby_posts WHERE id = ?")
    .get(id) as { id: string; host_user_id: string } | undefined;

  if (!lobby) {
    return NextResponse.json({ error: "找不到該揪團" }, { status: 404 });
  }
  if (lobby.host_user_id !== user.id) {
    return NextResponse.json({ error: "僅團主可修改狀態" }, { status: 403 });
  }

  const body = await request.json();
  const nextStatus = String(body.status ?? "");
  if (!["open", "closed", "converted"].includes(nextStatus)) {
    return NextResponse.json({ error: "無效的狀態" }, { status: 400 });
  }

  db.prepare("UPDATE lobby_posts SET status = ? WHERE id = ?").run(
    nextStatus,
    id
  );

  return NextResponse.json({ ok: true, status: nextStatus });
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
    .prepare("DELETE FROM lobby_posts WHERE id = ? AND host_user_id = ?")
    .run(id, user.id);

  if (Number(result.changes) === 0) {
    return NextResponse.json(
      { error: "找不到該揪團或無權限刪除" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
