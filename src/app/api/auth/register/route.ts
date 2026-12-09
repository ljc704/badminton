import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim().toLowerCase();
    const displayName = String(body.displayName ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || username.length < 2 || username.length > 32) {
      return NextResponse.json(
        { error: "帳號長度需為 2 至 32 個字元" },
        { status: 400 }
      );
    }
    if (!/^[a-z0-9_.-]+$/.test(username)) {
      return NextResponse.json(
        { error: "帳號僅能包含英文字母、數字、底線或點號" },
        { status: 400 }
      );
    }
    if (!displayName || displayName.length > 40) {
      return NextResponse.json(
        { error: "請輸入顯示名稱（最多 40 字）" },
        { status: 400 }
      );
    }
    if (password.length < 4) {
      return NextResponse.json(
        { error: "密碼長度至少需要 4 個字元" },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT id FROM users WHERE username = ?")
      .get(username);

    if (existing) {
      return NextResponse.json(
        { error: "此帳號已被註冊，請換一個帳號或直接登入" },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      "INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(userId, username, displayName, passwordHash, now);

    await createSession(userId);

    return NextResponse.json({
      user: {
        id: userId,
        username,
        displayName,
      },
    });
  } catch {
    return NextResponse.json({ error: "註冊失敗，請稍後再試" }, { status: 500 });
  }
}
