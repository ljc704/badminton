import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface MatchRow {
  id: string;
  user_id: string;
  title: string;
  play_date: string;
  venue: string;
  court_count: number;
  hours: number;
  total_court_fee: number;
  notes: string;
  created_at: string;
}

interface ParticipantRow {
  id: string;
  match_id: string;
  name: string;
  amount_due: number;
  is_paid: number;
  paid_at: string | null;
  sort_order: number;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "請先登入" }, { status: 401 });
  }

  const db = getDb();
  const matchRows = db
    .prepare(
      `
      SELECT id, user_id, title, play_date, venue, court_count, hours, total_court_fee, notes, created_at
      FROM matches
      WHERE user_id = ?
      ORDER BY play_date DESC, created_at DESC
      `
    )
    .all(user.id) as unknown as MatchRow[];

  const participantRows = db
    .prepare(
      `
      SELECT p.id, p.match_id, p.name, p.amount_due, p.is_paid, p.paid_at, p.sort_order
      FROM participants p
      JOIN matches m ON m.id = p.match_id
      WHERE m.user_id = ?
      ORDER BY p.sort_order ASC
      `
    )
    .all(user.id) as unknown as ParticipantRow[];

  const byMatch = new Map<string, ParticipantRow[]>();
  const playerFrequency = new Map<string, number>();

  for (const p of participantRows) {
    const list = byMatch.get(p.match_id) ?? [];
    list.push(p);
    byMatch.set(p.match_id, list);
    playerFrequency.set(p.name, (playerFrequency.get(p.name) ?? 0) + 1);
  }

  const matches = matchRows.map((m) => {
    const participants = (byMatch.get(m.id) ?? []).map((p) => ({
      id: p.id,
      matchId: p.match_id,
      name: p.name,
      amountDue: p.amount_due,
      isPaid: Boolean(p.is_paid),
      paidAt: p.paid_at,
    }));
    const paidCount = participants.filter((p) => p.isPaid).length;
    const unpaidAmount = participants
      .filter((p) => !p.isPaid)
      .reduce((sum, p) => sum + p.amountDue, 0);

    return {
      id: m.id,
      title: m.title,
      playDate: m.play_date,
      venue: m.venue,
      courtCount: m.court_count,
      hours: m.hours,
      totalCourtFee: m.total_court_fee,
      notes: m.notes,
      createdAt: m.created_at,
      participants,
      paidCount,
      unpaidAmount,
    };
  });

  const frequentPlayers = Array.from(playerFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([name]) => name);

  return NextResponse.json({ matches, frequentPlayers });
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
    const venue = String(body.venue ?? "").trim();
    const courtCount = Math.max(1, Math.min(20, Number(body.courtCount) || 1));
    const hours = Math.max(0.5, Math.min(12, Number(body.hours) || 2));
    const totalCourtFee = Math.round(Number(body.totalCourtFee) || 0);
    const notes = String(body.notes ?? "").trim();
    const rawPlayers: unknown[] = Array.isArray(body.players) ? body.players : [];

    const players = rawPlayers
      .map((item) => {
        if (typeof item === "string") {
          return { name: item.trim(), isPaid: false };
        }
        if (item && typeof item === "object") {
          const obj = item as { name?: unknown; isPaid?: unknown };
          return {
            name: String(obj.name ?? "").trim(),
            isPaid: Boolean(obj.isPaid),
          };
        }
        return { name: "", isPaid: false };
      })
      .filter((p) => p.name.length > 0);

    if (!playDate) {
      return NextResponse.json({ error: "請選擇打球日期" }, { status: 400 });
    }
    if (!venue && !title) {
      return NextResponse.json({ error: "請輸入場館名稱或開團標題" }, { status: 400 });
    }
    if (totalCourtFee <= 0) {
      return NextResponse.json({ error: "總場地費需大於 0" }, { status: 400 });
    }
    if (players.length === 0) {
      return NextResponse.json({ error: "請至少加入 1 位球友" }, { status: 400 });
    }

    const db = getDb();
    const matchId = crypto.randomUUID();
    const now = new Date().toISOString();
    const finalTitle = title || `${venue} 羽球團`;
    const finalVenue = venue || title;
    const perPerson = Math.round(totalCourtFee / players.length);

    db.prepare(
      `
      INSERT INTO matches (id, user_id, title, play_date, venue, court_count, hours, total_court_fee, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
    ).run(
      matchId,
      user.id,
      finalTitle,
      playDate,
      finalVenue,
      courtCount,
      hours,
      totalCourtFee,
      notes,
      now
    );

    const insertParticipant = db.prepare(
      `
      INSERT INTO participants (id, match_id, name, amount_due, is_paid, paid_at, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `
    );

    const createdParticipants = players.map((p, idx) => {
      const pid = crypto.randomUUID();
      const paidAt = p.isPaid ? now : null;
      insertParticipant.run(
        pid,
        matchId,
        p.name,
        perPerson,
        p.isPaid ? 1 : 0,
        paidAt,
        idx
      );
      return {
        id: pid,
        matchId,
        name: p.name,
        amountDue: perPerson,
        isPaid: p.isPaid,
        paidAt,
      };
    });

    return NextResponse.json({
      match: {
        id: matchId,
        title: finalTitle,
        playDate,
        venue: finalVenue,
        courtCount,
        hours,
        totalCourtFee,
        notes,
        createdAt: now,
        participants: createdParticipants,
        paidCount: createdParticipants.filter((p) => p.isPaid).length,
        unpaidAmount: createdParticipants
          .filter((p) => !p.isPaid)
          .reduce((sum, p) => sum + p.amountDue, 0),
      },
    });
  } catch {
    return NextResponse.json({ error: "建立開團紀錄失敗" }, { status: 500 });
  }
}
