import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "badminton.db");

declare global {
  var __badmintonDb: DatabaseSync | undefined;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      play_date TEXT NOT NULL,
      venue TEXT NOT NULL,
      court_count INTEGER NOT NULL DEFAULT 1,
      hours REAL NOT NULL DEFAULT 2,
      total_court_fee INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL,
      name TEXT NOT NULL,
      amount_due INTEGER NOT NULL,
      is_paid INTEGER NOT NULL DEFAULT 0,
      paid_at TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_matches_user_date ON matches(user_id, play_date DESC, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_participants_match ON participants(match_id, sort_order ASC);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS lobby_posts (
      id TEXT PRIMARY KEY,
      host_user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      play_date TEXT NOT NULL,
      play_time TEXT NOT NULL,
      venue TEXT NOT NULL,
      level_note TEXT NOT NULL DEFAULT '',
      max_players INTEGER NOT NULL DEFAULT 8,
      estimated_court_fee INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      FOREIGN KEY (host_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lobby_signups (
      id TEXT PRIMARY KEY,
      lobby_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      player_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(lobby_id, user_id),
      FOREIGN KEY (lobby_id) REFERENCES lobby_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_lobby_date ON lobby_posts(play_date ASC, created_at DESC);
  `);
}

function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function seedDemoAccount(db: DatabaseSync) {
  const existing = db
    .prepare("SELECT id FROM users WHERE username = ?")
    .get("demo") as { id: string } | undefined;

  if (existing) return;

  const userId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    "INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(userId, "demo", "示範團長（阿傑）", hashPasswordSync("demo1234"), now);

  const sampleMatches = [
    {
      title: "週三晚間暢打團",
      play_date: "2026-12-02",
      venue: "大安運動中心 3F",
      court_count: 2,
      hours: 2,
      total_court_fee: 1400,
      notes: "2面場打2小時，含冷氣",
      players: [
        { name: "阿傑", paid: true },
        { name: "小宇", paid: true },
        { name: "怡君", paid: true },
        { name: "志豪", paid: false },
        { name: "Kevin", paid: false },
        { name: "佩珊", paid: true },
        { name: "大頭", paid: true },
      ],
    },
    {
      title: "週末早鳥歡樂場",
      play_date: "2026-11-28",
      venue: "內湖運動中心",
      court_count: 1,
      hours: 2,
      total_court_fee: 900,
      notes: "週六早上 08:00-10:00",
      players: [
        { name: "阿傑", paid: true },
        { name: "小宇", paid: true },
        { name: "怡君", paid: true },
        { name: "佩珊", paid: true },
        { name: "阿哲", paid: true },
        { name: "Mia", paid: true },
      ],
    },
  ];

  const insertMatch = db.prepare(`
    INSERT INTO matches (id, user_id, title, play_date, venue, court_count, hours, total_court_fee, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertParticipant = db.prepare(`
    INSERT INTO participants (id, match_id, name, amount_due, is_paid, paid_at, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const m of sampleMatches) {
    const matchId = crypto.randomUUID();
    insertMatch.run(
      matchId,
      userId,
      m.title,
      m.play_date,
      m.venue,
      m.court_count,
      m.hours,
      m.total_court_fee,
      m.notes,
      now
    );

    const perPerson = Math.round(m.total_court_fee / m.players.length);
    m.players.forEach((p, idx) => {
      insertParticipant.run(
        crypto.randomUUID(),
        matchId,
        p.name,
        perPerson,
        p.paid ? 1 : 0,
        p.paid ? now : null,
        idx
      );
    });
  }

  // Seed a second user and sample plaza lobbies
  const amyId = crypto.randomUUID();
  db.prepare(
    "INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(amyId, "amy_lin", "Amy（內湖團主）", hashPasswordSync("demo1234"), now);

  const lobby1Id = crypto.randomUUID();
  const lobby2Id = crypto.randomUUID();

  db.prepare(
    `INSERT INTO lobby_posts (id, host_user_id, title, play_date, play_time, venue, level_note, max_players, estimated_court_fee, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
  ).run(
    lobby1Id,
    amyId,
    "週五晚間內湖歡樂雙打團（缺 3 人）",
    "2026-12-11",
    "19:30 - 21:30",
    "內湖運動中心 7F",
    "新手友善～初階中下皆可",
    8,
    1200,
    now
  );

  db.prepare(
    `INSERT INTO lobby_posts (id, host_user_id, title, play_date, play_time, venue, level_note, max_players, estimated_court_fee, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
  ).run(
    lobby2Id,
    userId,
    "週日早上大安早鳥流汗局",
    "2026-12-13",
    "09:00 - 11:00",
    "大安運動中心 3F",
    "中階雙打、自備球拍",
    6,
    900,
    now
  );

  const insertSignup = db.prepare(
    "INSERT INTO lobby_signups (id, lobby_id, user_id, player_name, created_at) VALUES (?, ?, ?, ?, ?)"
  );
  insertSignup.run(crypto.randomUUID(), lobby1Id, amyId, "Amy（內湖團主）", now);
  insertSignup.run(crypto.randomUUID(), lobby2Id, userId, "示範團長（阿傑）", now);
}

export function getDb(): DatabaseSync {
  if (!globalThis.__badmintonDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    seedDemoAccount(db);
    globalThis.__badmintonDb = db;
  }
  return globalThis.__badmintonDb;
}
