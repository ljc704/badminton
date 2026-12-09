import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const lobby = db
    .prepare("SELECT id, max_players, status FROM lobby_posts WHERE id = ?")
    .get(id) as { id: string; max_players: number; status: string } | undefined;

  if (!lobby) {
    return NextResponse.json({ error: "找不到該揪團貼文" }, { status: 404 });
  }

  const existing = db
    .prepare("SELECT id FROM lobby_signups WHERE lobby_id = ? AND user_id = ?")
    .get(id, user.id) as { id: string } | undefined;

  if (existing) {
    db.prepare("DELETE FROM lobby_signups WHERE id = ?").run(existing.id);
    return NextResponse.json({ joined: false });
  }

  if (lobby.status !== "open") {
    return NextResponse.json(
      { error: "此揪團目前已關閉報名" },
      { status: 400 }
    );
  }

  const countRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM lobby_signups WHERE lobby_id = ?")
    .get(id) as { cnt: number };

  if (Number(countRow.cnt) >= lobby.max_players) {
    return NextResponse.json(
      { error: "此揪團人數已額滿" },
      { status: 400 }
    );
  }

  db.prepare(
    "INSERT INTO lobby_signups (id, lobby_id, user_id, player_name, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(crypto.randomUUID(), id, user.id, user.displayName, new Date().toISOString());

  return NextResponse.json({ joined: true });
}
