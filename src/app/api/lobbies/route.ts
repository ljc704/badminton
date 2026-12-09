import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface LobbyRow {
  id: string;
  host_user_id: string;
  host_name: string;
  title: string;
  play_date: string;
  play_time: string;
  venue: string;
  level_note: string;
  max_players: number;
  estimated_court_fee: number;
  status: string;
  created_at: string;
}

interface SignupRow {
  id: string;
  lobby_id: string;
  user_id: string;
  player_name: string;
  created_at: string;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT l.id, l.host_user_id, u.display_name AS host_name, l.title, l.play_date,
             l.play_time, l.venue, l.level_note, l.max_players, l.estimated_court_fee,
             l.status, l.created_at
      FROM lobby_posts l
      JOIN users u ON u.id = l.host_user_id
      ORDER BY l.play_date ASC, l.created_at DESC
      `
    )
    .all() as unknown as LobbyRow[];

  const signupRows = db
    .prepare(
      `
      SELECT id, lobby_id, user_id, player_name, created_at
      FROM lobby_signups
      ORDER BY created_at ASC
      `
    )
    .all() as unknown as SignupRow[];

  const signupsByLobby = new Map<string, SignupRow[]>();
  for (const s of signupRows) {
    const list = signupsByLobby.get(s.lobby_id) ?? [];
    list.push(s);
    signupsByLobby.set(s.lobby_id, list);
  }

  const lobbies = rows.map((r) => {
    const signups = (signupsByLobby.get(r.id) ?? []).map((s) => ({
      id: s.id,
      userId: s.user_id,
      playerName: s.player_name,
      createdAt: s.created_at,
    }));

    return {
      id: r.id,
      hostUserId: r.host_user_id,
      hostName: r.host_name,
      isHost: r.host_user_id === user.id,
      hasJoined: signups.some((s) => s.userId === user.id),
      title: r.title,
      playDate: r.play_date,
      playTime: r.play_time,
      venue: r.venue,
      levelNote: r.level_note,
      maxPlayers: r.max_players,
      estimatedCourtFee: r.estimated_court_fee,
      status: r.status,
      createdAt: r.created_at,
      signups,
    };
  });

  return NextResponse.json({ lobbies });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const playDate = String(body.playDate ?? "").trim();
    const playTime = String(body.playTime ?? "").trim() || "19:00 - 21:00";
    const venue = String(body.venue ?? "").trim();
    const levelNote = String(body.levelNote ?? "").trim();
    const maxPlayers = Math.max(2, Math.min(32, Number(body.maxPlayers) || 8));
    const estimatedCourtFee = Math.max(
      0,
      Math.round(Number(body.estimatedCourtFee) || 0)
    );
    const joinAsHost = body.joinAsHost !== false;

    if (!playDate) {
      return NextResponse.json({ error: "請選擇打球日期" }, { status: 400 });
    }
    if (!venue && !title) {
      return NextResponse.json(
        { error: "請輸入揪團標題或場館名稱" },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const finalTitle = title || `${venue} 揪打羽球`;
    const finalVenue = venue || title;

    db.prepare(
      `
      INSERT INTO lobby_posts (id, host_user_id, title, play_date, play_time, venue, level_note, max_players, estimated_court_fee, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
      `
    ).run(
      id,
      user.id,
      finalTitle,
      playDate,
      playTime,
      finalVenue,
      levelNote,
      maxPlayers,
      estimatedCourtFee,
      now
    );

    if (joinAsHost) {
      db.prepare(
        "INSERT INTO lobby_signups (id, lobby_id, user_id, player_name, created_at) VALUES (?, ?, ?, ?, ?)"
      ).run(crypto.randomUUID(), id, user.id, user.displayName, now);
    }

    return NextResponse.json({ id });
  } catch {
    return NextResponse.json({ error: "發布揪團失敗" }, { status: 500 });
  }
}
