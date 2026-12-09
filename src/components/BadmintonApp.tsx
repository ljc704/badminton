"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRightCircle,
  ArrowUpDown,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Compass,
  Copy,
  Lock,
  MapPin,
  Plus,
  Receipt,
  Search,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  CustomSelectMenu,
  MenuOption,
  StepperControl,
  UserAccountMenu,
} from "./CustomMenus";

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
}

interface Participant {
  id: string;
  matchId: string;
  name: string;
  amountDue: number;
  isPaid: boolean;
  paidAt: string | null;
}

interface MatchRecord {
  id: string;
  title: string;
  playDate: string;
  venue: string;
  courtCount: number;
  hours: number;
  totalCourtFee: number;
  notes: string;
  createdAt: string;
  participants: Participant[];
  paidCount: number;
  unpaidAmount: number;
}

interface LobbySignup {
  id: string;
  userId: string;
  playerName: string;
  createdAt: string;
}

interface LobbyPost {
  id: string;
  hostUserId: string;
  hostName: string;
  isHost: boolean;
  hasJoined: boolean;
  title: string;
  playDate: string;
  playTime: string;
  venue: string;
  levelNote: string;
  maxPlayers: number;
  estimatedCourtFee: number;
  status: "open" | "closed" | "converted";
  createdAt: string;
  signups: LobbySignup[];
}

const FEE_PRESETS = [600, 800, 900, 1000, 1200, 1400, 1600];

const VENUE_OPTIONS: MenuOption[] = [
  { value: "大安運動中心 3F", label: "大安運動中心 3F", sublabel: "台北市大安區" },
  { value: "內湖運動中心 7F", label: "內湖運動中心 7F", sublabel: "台北市內湖區" },
  { value: "信義運動中心 6F", label: "信義運動中心 6F", sublabel: "台北市信義區" },
  { value: "松山運動中心", label: "松山運動中心", sublabel: "台北市松山區" },
  { value: "南港運動中心", label: "南港運動中心", sublabel: "台北市南港區" },
  { value: "中山運動中心", label: "中山運動中心", sublabel: "台北市中山區" },
  { value: "士林運動中心", label: "士林運動中心", sublabel: "台北市士林區" },
  { value: "板橋國民運動中心", label: "板橋國民運動中心", sublabel: "新北市板橋區" },
];

const HOUR_OPTIONS: MenuOption[] = [
  { value: "1", label: "1 小時" },
  { value: "1.5", label: "1.5 小時" },
  { value: "2", label: "2 小時", sublabel: "最常見時段" },
  { value: "3", label: "3 小時" },
  { value: "4", label: "4 小時" },
];

const TIME_SLOT_OPTIONS: MenuOption[] = [
  { value: "08:00 - 10:00", label: "08:00 - 10:00", sublabel: "早鳥晨間場" },
  { value: "09:00 - 11:00", label: "09:00 - 11:00", sublabel: "週末上午場" },
  { value: "14:00 - 16:00", label: "14:00 - 16:00", sublabel: "午後休閒場" },
  { value: "18:00 - 20:00", label: "18:00 - 20:00", sublabel: "下班第一場" },
  { value: "19:00 - 21:00", label: "19:00 - 21:00", sublabel: "晚間熱門時段" },
  { value: "19:30 - 21:30", label: "19:30 - 21:30", sublabel: "晚間黃金時段" },
  { value: "20:00 - 22:00", label: "20:00 - 22:00", sublabel: "晚間暢打場" },
];

const LEVEL_OPTIONS: MenuOption[] = [
  { value: "新手友善（歡樂流汗）", label: "新手友善（歡樂流汗）", dotColor: "#16a34a" },
  { value: "初階～中下（懂基本輪轉）", label: "初階～中下（懂基本輪轉）", dotColor: "#0d9488" },
  { value: "中階雙打（有來回多拍）", label: "中階雙打（有來回多拍）", dotColor: "#d97706" },
  { value: "中高～進階（競技強度）", label: "中高～進階（競技強度）", dotColor: "#dc2626" },
  { value: "不限程度皆歡迎", label: "不限程度皆歡迎", dotColor: "#64748b" },
];

const SORT_OPTIONS: MenuOption[] = [
  { value: "date_desc", label: "日期：新 → 舊" },
  { value: "date_asc", label: "日期：舊 → 新" },
  { value: "unpaid_desc", label: "待收款：高 → 低" },
  { value: "fee_desc", label: "總金額：高 → 低" },
];

function ShuttlecockMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 18a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
      <path d="M9.5 18.5 5 5l4 1.5L12 3l3 3.5L19 5l-4.5 13.5" />
      <path d="M7.5 11.5h9" />
    </svg>
  );
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function BadmintonApp({
  initialUser,
}: {
  initialUser: AuthUser | null;
}) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Active top-level tab
  const [activeTab, setActiveTab] = useState<"ledger" | "plaza">("ledger");

  // Matches state
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [frequentPlayers, setFrequentPlayers] = useState<string[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Plaza (Lobbies) state
  const [lobbies, setLobbies] = useState<LobbyPost[]>([]);
  const [lobbyFilter, setLobbyFilter] = useState<"all" | "open" | "mine">("all");
  const [lobbySearch, setLobbySearch] = useState("");
  const [lobbyTitle, setLobbyTitle] = useState("");
  const [lobbyDate, setLobbyDate] = useState(getTodayDateString);
  const [lobbyTime, setLobbyTime] = useState("19:30 - 21:30");
  const [lobbyVenue, setLobbyVenue] = useState("");
  const [lobbyMaxPlayers, setLobbyMaxPlayers] = useState("8");
  const [lobbyEstFee, setLobbyEstFee] = useState("1200");
  const [lobbyLevel, setLobbyLevel] = useState("歡樂雙打 / 新手友善");
  const [lobbyJoinSelf, setLobbyJoinSelf] = useState(true);
  const [lobbyError, setLobbyError] = useState("");
  const [submittingLobby, setSubmittingLobby] = useState(false);

  // New match form state
  const [playDate, setPlayDate] = useState(getTodayDateString);
  const [venue, setVenue] = useState("");
  const [title, setTitle] = useState("");
  const [courtCount, setCourtCount] = useState("1");
  const [hours, setHours] = useState("2");
  const [totalCourtFee, setTotalCourtFee] = useState("1000");
  const [notes, setNotes] = useState("");
  const [playerInput, setPlayerInput] = useState("");
  const [players, setPlayers] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [submittingMatch, setSubmittingMatch] = useState(false);

  // Filter & feedback state
  const [statusFilter, setStatusFilter] = useState<"all" | "unpaid" | "settled">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("date_desc");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchMatches = useCallback(async () => {
    try {
      const res = await fetch("/api/matches", { cache: "no-store" });
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setMatches(data.matches ?? []);
      setFrequentPlayers(data.frequentPlayers ?? []);
    } finally {
      setLoadingMatches(false);
    }
  }, []);

  const fetchLobbies = useCallback(async () => {
    try {
      const res = await fetch("/api/lobbies", { cache: "no-store" });
      if (res.status === 401) {
        setUser(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setLobbies(data.lobbies ?? []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([
      fetch("/api/matches", { cache: "no-store" }),
      fetch("/api/lobbies", { cache: "no-store" }),
    ])
      .then(async ([matchRes, lobbyRes]) => {
        if (cancelled) return;
        if (matchRes.status === 401 || lobbyRes.status === 401) {
          setUser(null);
          return;
        }
        if (matchRes.ok) {
          const data = await matchRes.json();
          if (!cancelled) {
            setMatches(data.matches ?? []);
            setFrequentPlayers(data.frequentPlayers ?? []);
            setLoadingMatches(false);
          }
        }
        if (lobbyRes.ok) {
          const lobbyData = await lobbyRes.json();
          if (!cancelled) {
            setLobbies(lobbyData.lobbies ?? []);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingMatches(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const endpoint =
        authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login"
          ? { username, password }
          : { username, displayName, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "操作失敗");
        return;
      }
      setUser(data.user);
      setPassword("");
    } catch {
      setAuthError("網路連線異常，請稍後再試");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleDemoLogin() {
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "demo", password: "demo1234" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "示範登入失敗");
        return;
      }
      setUser(data.user);
    } catch {
      setAuthError("網路連線異常，請稍後再試");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMatches([]);
    setFrequentPlayers([]);
  }

  function addPlayerByName(raw: string) {
    const clean = raw.trim();
    if (!clean) return;
    if (players.includes(clean)) {
      setPlayerInput("");
      return;
    }
    setPlayers((prev) => [...prev, clean]);
    setPlayerInput("");
    setFormError("");
  }

  function removePlayer(name: string) {
    setPlayers((prev) => prev.filter((p) => p !== name));
  }

  const parsedFee = Math.max(0, Math.round(Number(totalCourtFee) || 0));
  const exactPerPerson = players.length > 0 ? parsedFee / players.length : 0;
  const roundedPerPerson =
    players.length > 0 ? Math.round(exactPerPerson) : 0;

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    if (!venue.trim() && !title.trim()) {
      setFormError("請填寫場館名稱或開團標題");
      return;
    }
    if (parsedFee <= 0) {
      setFormError("總場地費需大於 0");
      return;
    }
    if (players.length === 0) {
      setFormError("請至少加入 1 位打球球友");
      return;
    }

    setSubmittingMatch(true);
    try {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playDate,
          venue: venue.trim(),
          title: title.trim(),
          courtCount: Number(courtCount) || 1,
          hours: Number(hours) || 2,
          totalCourtFee: parsedFee,
          notes: notes.trim(),
          players,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "儲存失敗");
        return;
      }

      setVenue("");
      setTitle("");
      setNotes("");
      setPlayers([]);
      await fetchMatches();
    } catch {
      setFormError("儲存失敗，請檢查連線");
    } finally {
      setSubmittingMatch(false);
    }
  }

  async function handleTogglePaid(matchId: string, participant: Participant) {
    const nextPaid = !participant.isPaid;

    // Optimistic update
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        const updatedParticipants = m.participants.map((p) =>
          p.id === participant.id ? { ...p, isPaid: nextPaid } : p
        );
        return {
          ...m,
          participants: updatedParticipants,
          paidCount: updatedParticipants.filter((p) => p.isPaid).length,
          unpaidAmount: updatedParticipants
            .filter((p) => !p.isPaid)
            .reduce((sum, p) => sum + p.amountDue, 0),
        };
      })
    );

    const res = await fetch(`/api/participants/${participant.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPaid: nextPaid }),
    });

    if (!res.ok) {
      await fetchMatches();
    }
  }

  async function handleMarkAllPaid(matchId: string) {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        const updatedParticipants = m.participants.map((p) => ({
          ...p,
          isPaid: true,
        }));
        return {
          ...m,
          participants: updatedParticipants,
          paidCount: updatedParticipants.length,
          unpaidAmount: 0,
        };
      })
    );

    await fetch(`/api/matches/${matchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_paid" }),
    });
  }

  async function handleDeleteMatch(matchId: string) {
    setMatches((prev) => prev.filter((m) => m.id !== matchId));
    await fetch(`/api/matches/${matchId}`, { method: "DELETE" });
  }

  async function handleCopySummary(match: MatchRecord) {
    const perPerson =
      match.participants.length > 0
        ? match.participants[0].amountDue
        : Math.round(match.totalCourtFee);
    const lines = [
      `🏸 ${match.title} (${match.playDate})`,
      `📍 場館：${match.venue}（${match.courtCount}面場 / ${match.hours}小時）`,
      `💰 總場地費：$${match.totalCourtFee} ÷ ${match.participants.length}人 = 每人 $${perPerson}`,
      "",
      ...match.participants.map(
        (p) => `${p.isPaid ? "✅" : "⏳"} ${p.name}：$${p.amountDue}${p.isPaid ? "（已付）" : "（未付）"}`
      ),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopiedId(match.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const stats = useMemo(() => {
    const totalMatches = matches.length;
    const totalSpent = matches.reduce((sum, m) => sum + m.totalCourtFee, 0);
    const totalUnpaid = matches.reduce((sum, m) => sum + m.unpaidAmount, 0);
    const totalSlots = matches.reduce((sum, m) => sum + m.participants.length, 0);
    const paidSlots = matches.reduce((sum, m) => sum + m.paidCount, 0);
    const collectionRate =
      totalSlots > 0 ? Math.round((paidSlots / totalSlots) * 100) : 100;

    return { totalMatches, totalSpent, totalUnpaid, collectionRate };
  }, [matches]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = matches.filter((m) => {
      if (statusFilter === "unpaid" && m.unpaidAmount === 0) return false;
      if (statusFilter === "settled" && m.unpaidAmount > 0) return false;
      if (!q) return true;
      const inTitle = m.title.toLowerCase().includes(q);
      const inVenue = m.venue.toLowerCase().includes(q);
      const inPlayers = m.participants.some((p) =>
        p.name.toLowerCase().includes(q)
      );
      return inTitle || inVenue || inPlayers;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "date_asc") return a.playDate.localeCompare(b.playDate);
      if (sortBy === "unpaid_desc") return b.unpaidAmount - a.unpaidAmount;
      if (sortBy === "fee_desc") return b.totalCourtFee - a.totalCourtFee;
      return b.playDate.localeCompare(a.playDate);
    });
  }, [matches, statusFilter, searchQuery, sortBy]);

  async function handleCreateLobby(e: React.FormEvent) {
    e.preventDefault();
    setLobbyError("");

    if (!lobbyVenue.trim() && !lobbyTitle.trim()) {
      setLobbyError("請輸入揪團標題或場館名稱");
      return;
    }

    setSubmittingLobby(true);
    try {
      const res = await fetch("/api/lobbies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lobbyTitle.trim(),
          playDate: lobbyDate,
          playTime: lobbyTime.trim(),
          venue: lobbyVenue.trim(),
          maxPlayers: Number(lobbyMaxPlayers) || 8,
          estimatedCourtFee: Number(lobbyEstFee) || 0,
          levelNote: lobbyLevel.trim(),
          joinAsHost: lobbyJoinSelf,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLobbyError(data.error ?? "發布揪團失敗");
        return;
      }
      setLobbyTitle("");
      setLobbyVenue("");
      await fetchLobbies();
    } catch {
      setLobbyError("發布失敗，請檢查連線");
    } finally {
      setSubmittingLobby(false);
    }
  }

  async function handleToggleJoinLobby(lobbyId: string) {
    const res = await fetch(`/api/lobbies/${lobbyId}/join`, {
      method: "POST",
    });
    if (!res.ok) {
      const data = await res.json();
      setLobbyError(data.error ?? "報名操作失敗");
    }
    await fetchLobbies();
  }

  async function handleToggleLobbyStatus(lobby: LobbyPost) {
    const nextStatus = lobby.status === "open" ? "closed" : "open";
    await fetch(`/api/lobbies/${lobby.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await fetchLobbies();
  }

  async function handleDeleteLobby(lobbyId: string) {
    setLobbies((prev) => prev.filter((l) => l.id !== lobbyId));
    await fetch(`/api/lobbies/${lobbyId}`, { method: "DELETE" });
  }

  async function handleConvertLobbyToMatch(lobby: LobbyPost) {
    const playerNames = lobby.signups.map((s) => s.playerName);
    if (playerNames.length === 0) {
      setLobbyError("目前尚無報名球友，無法轉入分帳");
      return;
    }

    const res = await fetch("/api/matches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        playDate: lobby.playDate,
        venue: lobby.venue,
        title: lobby.title,
        courtCount: 1,
        hours: 2,
        totalCourtFee: lobby.estimatedCourtFee > 0 ? lobby.estimatedCourtFee : 1000,
        notes: `從揪團廣場轉入（${lobby.playTime}）`,
        players: playerNames,
      }),
    });

    if (res.ok) {
      await fetch(`/api/lobbies/${lobby.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "converted" }),
      });
      await Promise.all([fetchMatches(), fetchLobbies()]);
      setActiveTab("ledger");
    }
  }

  const openLobbyCount = useMemo(
    () => lobbies.filter((l) => l.status === "open").length,
    [lobbies]
  );

  const filteredLobbies = useMemo(() => {
    const q = lobbySearch.trim().toLowerCase();
    return lobbies.filter((l) => {
      if (lobbyFilter === "open" && l.status !== "open") return false;
      if (lobbyFilter === "mine" && !l.isHost && !l.hasJoined) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.venue.toLowerCase().includes(q) ||
        l.hostName.toLowerCase().includes(q) ||
        l.signups.some((s) => s.playerName.toLowerCase().includes(q))
      );
    });
  }, [lobbies, lobbyFilter, lobbySearch]);

  if (!user) {
    return (
      <>
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand">
              <div className="brand-mark">
                <ShuttlecockMark />
              </div>
              <div>
                <span className="brand-title">羽球分帳 CourtSplit</span>
                <span className="brand-sub">場地費均分與收款追蹤</span>
              </div>
            </div>
          </div>
        </header>

        <main className="auth-wrapper">
          <section className="auth-card" aria-label="帳號登入與註冊">
            <div className="auth-header">
              <div
                className="brand-mark"
                style={{ margin: "0 auto", width: 44, height: 44 }}
              >
                <ShuttlecockMark />
              </div>
              <h1>{authMode === "login" ? "登入您的羽球團帳本" : "建立新團長帳號"}</h1>
              <p>記錄每次場地費用、自動均分金額並追蹤球友收款狀態</p>
            </div>

            <div className="segmented" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "login"}
                className={`segmented-btn ${authMode === "login" ? "active" : ""}`}
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
              >
                帳號登入
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "register"}
                className={`segmented-btn ${authMode === "register" ? "active" : ""}`}
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
              >
                免費註冊
              </button>
            </div>

            {authError && <div className="alert-error">{authError}</div>}

            <form onSubmit={handleAuthSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-username">
                  帳號（英數字）
                </label>
                <input
                  id="auth-username"
                  className="input"
                  type="text"
                  placeholder="例如：jason_badminton"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>

              {authMode === "register" && (
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-displayname">
                    顯示名稱（球友暱稱）
                  </label>
                  <input
                    id="auth-displayname"
                    className="input"
                    type="text"
                    placeholder="例如：阿傑"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="auth-password">
                  密碼
                </label>
                <input
                  id="auth-password"
                  className="input"
                  type="password"
                  placeholder="至少 4 個字元"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={
                    authMode === "login" ? "current-password" : "new-password"
                  }
                />
              </div>

              <button
                id="auth-submit-btn"
                type="submit"
                className="btn btn-primary btn-full"
                disabled={authLoading}
              >
                {authLoading
                  ? "處理中..."
                  : authMode === "login"
                  ? "登入帳本"
                  : "註冊並開始使用"}
              </button>
            </form>

            <div className="demo-divider">或快速體驗</div>

            <button
              id="demo-login-btn"
              type="button"
              className="btn btn-secondary btn-full"
              onClick={handleDemoLogin}
              disabled={authLoading}
            >
              使用示範帳號登入（demo / demo1234）
            </button>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <ShuttlecockMark />
            </div>
            <div>
              <span className="brand-title">羽球分帳 CourtSplit</span>
              <span className="brand-sub">場地費均分與收款追蹤</span>
            </div>
          </div>

          <nav className="nav-tabs" aria-label="主功能導覽">
            <button
              id="tab-ledger"
              type="button"
              className={`nav-tab ${activeTab === "ledger" ? "active" : ""}`}
              onClick={() => setActiveTab("ledger")}
            >
              <Receipt size={15} />
              分帳與紀錄
            </button>
            <button
              id="tab-plaza"
              type="button"
              className={`nav-tab ${activeTab === "plaza" ? "active" : ""}`}
              onClick={() => setActiveTab("plaza")}
            >
              <Compass size={15} />
              揪團廣場
              {openLobbyCount > 0 && (
                <span className="nav-badge mono">{openLobbyCount}</span>
              )}
            </button>
          </nav>

          <div className="user-bar">
            <UserAccountMenu
              displayName={user.displayName}
              username={user.username}
              activeTab={activeTab}
              onNavigate={setActiveTab}
              onLogout={handleLogout}
            />
          </div>
        </div>
      </header>

      <main className="container">
        <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
          {activeTab === "ledger" ? "羽球分帳與開團紀錄儀表板" : "羽球揪團廣場"}
        </h1>

        {activeTab === "ledger" ? (
          <>
        {/* Summary Stats */}
        <section className="stats-grid" aria-label="帳務統計總覽">
          <div className="stat-card">
            <div className="stat-label">累計開團次數</div>
            <div className="stat-value mono">{stats.totalMatches} 場</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">累計場地總支出</div>
            <div className="stat-value mono">
              NT$ {stats.totalSpent.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">尚待收款總額</div>
            <div className={`stat-value mono ${stats.totalUnpaid > 0 ? "warn" : "accent"}`}>
              NT$ {stats.totalUnpaid.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">整體收款進度</div>
            <div className="stat-value mono accent">{stats.collectionRate}%</div>
          </div>
        </section>

        <div className="workspace-grid">
          {/* Left Column: New Match Calculator */}
          <section className="panel" aria-label="新增開團與分帳計算">
            <h2 className="panel-title">
              <Plus size={18} />
              新增開團計算
            </h2>

            {formError && <div className="alert-error">{formError}</div>}

            <form onSubmit={handleCreateMatch}>
              <div className="input-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="match-date">
                    打球日期
                  </label>
                  <input
                    id="match-date"
                    className="input"
                    type="date"
                    value={playDate}
                    onChange={(e) => setPlayDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="match-venue">
                    場館名稱
                  </label>
                  <CustomSelectMenu
                    id="match-venue"
                    value={venue}
                    onChange={setVenue}
                    options={VENUE_OPTIONS}
                    placeholder="選擇或輸入場館..."
                    allowCustom
                    customPlaceholder="自訂場館名稱..."
                    icon={<MapPin size={14} />}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="match-title">
                  開團標題（選填，預設帶入場館名稱）
                </label>
                <input
                  id="match-title"
                  className="input"
                  type="text"
                  placeholder="例如：週三晚間暢打團"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="input-row-3">
                <div className="form-group">
                  <label className="form-label" htmlFor="match-courts">
                    場地數
                  </label>
                  <StepperControl
                    id="match-courts"
                    value={Number(courtCount) || 1}
                    onChange={(v) => setCourtCount(String(v))}
                    min={1}
                    max={20}
                    unit="面"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="match-hours">
                    時數
                  </label>
                  <CustomSelectMenu
                    id="match-hours"
                    value={hours}
                    onChange={setHours}
                    options={HOUR_OPTIONS}
                    icon={<Clock size={14} />}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="match-fee">
                    總場地費 (NT$)
                  </label>
                  <input
                    id="match-fee"
                    className="input mono"
                    type="number"
                    min={1}
                    value={totalCourtFee}
                    onChange={(e) => setTotalCourtFee(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">常用場地費快選</span>
                <div className="chip-row">
                  {FEE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`chip-btn mono ${
                        Number(totalCourtFee) === preset ? "selected" : ""
                      }`}
                      onClick={() => setTotalCourtFee(String(preset))}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="player-name-input">
                  打球球友名單（已加入 {players.length} 人）
                </label>
                <div className="player-add-row">
                  <input
                    id="player-name-input"
                    className="input"
                    type="text"
                    placeholder="輸入球友暱稱後按 Enter"
                    value={playerInput}
                    onChange={(e) => setPlayerInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addPlayerByName(playerInput);
                      }
                    }}
                  />
                  <button
                    id="add-player-btn"
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => addPlayerByName(playerInput)}
                  >
                    加入
                  </button>
                </div>

                {frequentPlayers.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-muted)",
                        display: "block",
                        marginBottom: 4,
                      }}
                    >
                      點擊常用球友快速加入：
                    </span>
                    <div className="chip-row" style={{ marginTop: 0 }}>
                      {frequentPlayers.map((fp) => {
                        const added = players.includes(fp);
                        return (
                          <button
                            key={fp}
                            type="button"
                            className={`chip-btn ${added ? "selected" : ""}`}
                            onClick={() =>
                              added ? removePlayer(fp) : addPlayerByName(fp)
                            }
                          >
                            {added ? "✓ " : "+ "}
                            {fp}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {players.length > 0 && (
                  <div className="player-tags">
                    {players.map((p) => (
                      <span key={p} className="player-tag">
                        {p}
                        <button
                          type="button"
                          aria-label={`移除 ${p}`}
                          onClick={() => removePlayer(p)}
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="match-notes">
                  備註（選填）
                </label>
                <input
                  id="match-notes"
                  className="input"
                  type="text"
                  placeholder="例如：第 2、3 號場地"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Live Calculation Preview */}
              <div className="split-preview">
                <div>
                  <div className="split-preview-label">即時均分試算</div>
                  <div className="split-preview-sub mono">
                    {players.length > 0
                      ? `$${parsedFee.toLocaleString()} ÷ ${players.length} 人${
                          exactPerPerson % 1 !== 0
                            ? `（精確 $${exactPerPerson.toFixed(1)}）`
                            : ""
                        }`
                      : "請加入球友以計算每人金額"}
                  </div>
                </div>
                <div className="split-preview-amount mono">
                  NT$ {roundedPerPerson.toLocaleString()}
                </div>
              </div>

              <button
                id="create-match-btn"
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submittingMatch}
              >
                {submittingMatch ? "儲存中..." : "儲存本次開團紀錄"}
              </button>
            </form>
          </section>

          {/* Right Column: Match History & Payment Tracking */}
          <section aria-label="歷史開團紀錄與收款追蹤">
            <div className="history-toolbar">
              <div className="filter-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "all"}
                  className={`filter-tab ${statusFilter === "all" ? "active" : ""}`}
                  onClick={() => setStatusFilter("all")}
                >
                  全部 ({matches.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "unpaid"}
                  className={`filter-tab ${statusFilter === "unpaid" ? "active" : ""}`}
                  onClick={() => setStatusFilter("unpaid")}
                >
                  尚有未收 ({matches.filter((m) => m.unpaidAmount > 0).length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === "settled"}
                  className={`filter-tab ${statusFilter === "settled" ? "active" : ""}`}
                  onClick={() => setStatusFilter("settled")}
                >
                  已結清 ({matches.filter((m) => m.unpaidAmount === 0).length})
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center", flex: 1, justifyContent: "flex-end", flexWrap: "wrap" }}>
                <div style={{ width: 165 }}>
                  <CustomSelectMenu
                    id="sort-matches-menu"
                    value={sortBy}
                    onChange={setSortBy}
                    options={SORT_OPTIONS}
                    icon={<ArrowUpDown size={13} />}
                    align="right"
                    compact
                  />
                </div>
                <div className="search-box">
                  <Search size={15} className="search-icon" />
                  <input
                    id="search-matches-input"
                    className="input"
                    type="search"
                    placeholder="搜尋場館、團名或球友..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {loadingMatches ? (
              <div className="empty-state">載入開團紀錄中...</div>
            ) : filteredMatches.length === 0 ? (
              <div className="empty-state">
                <strong>尚無符合條件的開團紀錄</strong>
                <p>在左側建立一筆新的羽球開團分帳，即可開始追蹤每位球友的收款狀態。</p>
              </div>
            ) : (
              <div className="match-list">
                {filteredMatches.map((match) => {
                  const totalPeople = match.participants.length;
                  const progressPct =
                    totalPeople > 0
                      ? Math.round((match.paidCount / totalPeople) * 100)
                      : 100;
                  const perPerson =
                    totalPeople > 0 ? match.participants[0].amountDue : 0;

                  return (
                    <article key={match.id} className="match-card">
                      <div className="match-head">
                        <div>
                          <h3 className="match-title">{match.title}</h3>
                          <div className="match-meta">
                            <span>
                              <Calendar
                                size={13}
                                style={{ verticalAlign: "-2px", marginRight: 4 }}
                              />
                              {match.playDate}
                            </span>
                            <span>
                              <MapPin
                                size={13}
                                style={{ verticalAlign: "-2px", marginRight: 4 }}
                              />
                              {match.venue}
                            </span>
                            <span>
                              <Clock
                                size={13}
                                style={{ verticalAlign: "-2px", marginRight: 4 }}
                              />
                              {match.courtCount} 面場 · {match.hours} hr
                            </span>
                            <span>
                              <Users
                                size={13}
                                style={{ verticalAlign: "-2px", marginRight: 4 }}
                              />
                              {totalPeople} 人
                            </span>
                          </div>
                        </div>

                        <div className="match-fee-box">
                          <div className="match-total mono">
                            NT$ {match.totalCourtFee.toLocaleString()}
                          </div>
                          <div className="match-per-person mono">
                            每人 NT$ {perPerson.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {match.notes && (
                        <p
                          style={{
                            marginTop: 8,
                            fontSize: "0.82rem",
                            color: "var(--text-muted)",
                          }}
                        >
                          備註：{match.notes}
                        </p>
                      )}

                      <div className="progress-wrap">
                        <div className="progress-head">
                          <span>
                            收款進度：{match.paidCount} / {totalPeople} 人已付
                          </span>
                          <span className="mono">
                            {match.unpaidAmount > 0
                              ? `待收 NT$ ${match.unpaidAmount.toLocaleString()}`
                              : "全數結清"}
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="participant-grid">
                        {match.participants.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            className={`participant-btn ${
                              p.isPaid ? "paid" : "unpaid"
                            }`}
                            onClick={() => handleTogglePaid(match.id, p)}
                            title="點擊切換已付款 / 未付款狀態"
                          >
                            <span className="participant-name">{p.name}</span>
                            <span className="participant-status mono">
                              {p.isPaid ? (
                                <>
                                  <Check size={13} /> 已付
                                </>
                              ) : (
                                <>${p.amountDue}</>
                              )}
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="match-actions">
                        <div className="match-actions-left">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleCopySummary(match)}
                          >
                            <Copy size={14} />
                            {copiedId === match.id
                              ? "已複製明細！"
                              : "複製結算明細"}
                          </button>
                          {match.unpaidAmount > 0 && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleMarkAllPaid(match.id)}
                            >
                              <CheckCheck size={14} />
                              全部標記已付
                            </button>
                          )}
                        </div>
                        <div className="match-actions-right">
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => handleDeleteMatch(match.id)}
                          >
                            <Trash2 size={14} />
                            刪除
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
          </>
        ) : (
          <div className="workspace-grid">
            {/* Left Column: Host a New Lobby */}
            <section className="panel" aria-label="發起新揪團">
              <h2 className="panel-title">
                <UserPlus size={18} />
                發起新揪團
              </h2>

              {lobbyError && <div className="alert-error">{lobbyError}</div>}

              <form onSubmit={handleCreateLobby}>
                <div className="form-group">
                  <label className="form-label" htmlFor="lobby-title">
                    揪團標題
                  </label>
                  <input
                    id="lobby-title"
                    className="input"
                    type="text"
                    placeholder="例如：週五晚上信義歡樂雙打（缺3人）"
                    value={lobbyTitle}
                    onChange={(e) => setLobbyTitle(e.target.value)}
                  />
                </div>

                <div className="input-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="lobby-date">
                      打球日期
                    </label>
                    <input
                      id="lobby-date"
                      className="input"
                      type="date"
                      value={lobbyDate}
                      onChange={(e) => setLobbyDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="lobby-time">
                      時段
                    </label>
                    <CustomSelectMenu
                      id="lobby-time"
                      value={lobbyTime}
                      onChange={setLobbyTime}
                      options={TIME_SLOT_OPTIONS}
                      allowCustom
                      customPlaceholder="自訂時段 (例 20:30 - 22:30)"
                      icon={<Clock size={14} />}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="lobby-venue">
                    場館地點
                  </label>
                  <CustomSelectMenu
                    id="lobby-venue"
                    value={lobbyVenue}
                    onChange={setLobbyVenue}
                    options={VENUE_OPTIONS}
                    placeholder="選擇或輸入場館..."
                    allowCustom
                    customPlaceholder="自訂場館名稱..."
                    icon={<MapPin size={14} />}
                  />
                </div>

                <div className="input-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="lobby-max">
                      人數上限
                    </label>
                    <StepperControl
                      id="lobby-max"
                      value={Number(lobbyMaxPlayers) || 8}
                      onChange={(v) => setLobbyMaxPlayers(String(v))}
                      min={2}
                      max={32}
                      unit="人"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="lobby-fee">
                      預估總場地費 (NT$)
                    </label>
                    <input
                      id="lobby-fee"
                      className="input mono"
                      type="number"
                      min={0}
                      value={lobbyEstFee}
                      onChange={(e) => setLobbyEstFee(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="lobby-level">
                    程度 / 備註說明
                  </label>
                  <CustomSelectMenu
                    id="lobby-level"
                    value={lobbyLevel}
                    onChange={setLobbyLevel}
                    options={LEVEL_OPTIONS}
                    allowCustom
                    customPlaceholder="自訂程度或備註..."
                  />
                </div>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "0.86rem",
                    color: "var(--text-secondary)",
                    marginBottom: 16,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={lobbyJoinSelf}
                    onChange={(e) => setLobbyJoinSelf(e.target.checked)}
                  />
                  發布時自己也先佔 1 個名額（+1）
                </label>

                <button
                  id="create-lobby-btn"
                  type="submit"
                  className="btn btn-primary btn-full"
                  disabled={submittingLobby}
                >
                  {submittingLobby ? "發布中..." : "發布到揪團廣場"}
                </button>
              </form>
            </section>

            {/* Right Column: Browse & Join Lobbies */}
            <section aria-label="揪團廣場列表">
              <div className="history-toolbar">
                <div className="filter-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lobbyFilter === "all"}
                    className={`filter-tab ${lobbyFilter === "all" ? "active" : ""}`}
                    onClick={() => setLobbyFilter("all")}
                  >
                    全部 ({lobbies.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lobbyFilter === "open"}
                    className={`filter-tab ${lobbyFilter === "open" ? "active" : ""}`}
                    onClick={() => setLobbyFilter("open")}
                  >
                    開放報名 ({openLobbyCount})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lobbyFilter === "mine"}
                    className={`filter-tab ${lobbyFilter === "mine" ? "active" : ""}`}
                    onClick={() => setLobbyFilter("mine")}
                  >
                    我開的 / 已報名
                  </button>
                </div>

                <div className="search-box">
                  <Search size={15} className="search-icon" />
                  <input
                    id="search-lobbies-input"
                    className="input"
                    type="search"
                    placeholder="搜尋場館、標題或團主..."
                    value={lobbySearch}
                    onChange={(e) => setLobbySearch(e.target.value)}
                  />
                </div>
              </div>

              {filteredLobbies.length === 0 ? (
                <div className="empty-state">
                  <strong>目前沒有符合條件的揪團</strong>
                  <p>在左側發起一場新揪團，看看誰有空一起來揮拍！</p>
                </div>
              ) : (
                <div className="match-list">
                  {filteredLobbies.map((lobby) => {
                    const currentCount = lobby.signups.length;
                    const isFull = currentCount >= lobby.maxPlayers;
                    const progressPct = Math.min(
                      100,
                      Math.round((currentCount / lobby.maxPlayers) * 100)
                    );
                    const estPerPerson =
                      lobby.estimatedCourtFee > 0 && currentCount > 0
                        ? Math.round(lobby.estimatedCourtFee / currentCount)
                        : lobby.estimatedCourtFee > 0
                        ? Math.round(lobby.estimatedCourtFee / lobby.maxPlayers)
                        : 0;

                    const statusLabel =
                      lobby.status === "converted"
                        ? "已轉入分帳"
                        : lobby.status === "closed"
                        ? "已關閉報名"
                        : isFull
                        ? "已額滿"
                        : `缺 ${lobby.maxPlayers - currentCount} 人`;

                    return (
                      <article key={lobby.id} className="match-card">
                        <div className="match-head">
                          <div>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                flexWrap: "wrap",
                              }}
                            >
                              <h3 className="match-title">{lobby.title}</h3>
                              <span
                                className={`lobby-status-badge ${lobby.status}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                            <div className="match-meta">
                              <span>團主：{lobby.hostName}</span>
                              <span>
                                <Calendar
                                  size={13}
                                  style={{ verticalAlign: "-2px", marginRight: 4 }}
                                />
                                {lobby.playDate} · {lobby.playTime}
                              </span>
                              <span>
                                <MapPin
                                  size={13}
                                  style={{ verticalAlign: "-2px", marginRight: 4 }}
                                />
                                {lobby.venue}
                              </span>
                            </div>
                          </div>

                          {lobby.estimatedCourtFee > 0 && (
                            <div className="match-fee-box">
                              <div className="match-total mono">
                                NT$ {lobby.estimatedCourtFee.toLocaleString()}
                              </div>
                              <div className="match-per-person mono">
                                預估每人 NT$ {estPerPerson.toLocaleString()}
                              </div>
                            </div>
                          )}
                        </div>

                        {lobby.levelNote && (
                          <p
                            style={{
                              marginTop: 8,
                              fontSize: "0.82rem",
                              color: "var(--text-secondary)",
                            }}
                          >
                            說明：{lobby.levelNote}
                          </p>
                        )}

                        <div className="progress-wrap">
                          <div className="progress-head">
                            <span>
                              報名人數：{currentCount} / {lobby.maxPlayers} 人
                            </span>
                            <span className="mono">{progressPct}%</span>
                          </div>
                          <div className="progress-track">
                            <div
                              className="progress-fill"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="signup-chip-list">
                          {lobby.signups.length === 0 ? (
                            <span
                              style={{
                                fontSize: "0.82rem",
                                color: "var(--text-muted)",
                              }}
                            >
                              目前尚未有人報名，搶先 +1 吧！
                            </span>
                          ) : (
                            lobby.signups.map((s) => (
                              <span
                                key={s.id}
                                className={`signup-chip ${
                                  s.userId === user.id ? "me" : ""
                                }`}
                              >
                                {s.playerName}
                                {s.userId === user.id ? "（我）" : ""}
                              </span>
                            ))
                          )}
                        </div>

                        <div className="match-actions">
                          <div className="match-actions-left">
                            {lobby.status === "open" || lobby.hasJoined ? (
                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  lobby.hasJoined ? "btn-secondary" : "btn-primary"
                                }`}
                                disabled={!lobby.hasJoined && isFull}
                                onClick={() => handleToggleJoinLobby(lobby.id)}
                              >
                                {lobby.hasJoined ? (
                                  <>
                                    <X size={14} /> 取消報名
                                  </>
                                ) : isFull ? (
                                  "名額已滿"
                                ) : (
                                  <>
                                    <Plus size={14} /> 我要 +1 報名
                                  </>
                                )}
                              </button>
                            ) : null}

                            {lobby.isHost && lobby.status !== "converted" && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleConvertLobbyToMatch(lobby)}
                              >
                                <ArrowRightCircle size={14} />
                                一鍵轉入分帳
                              </button>
                            )}
                          </div>

                          {lobby.isHost && (
                            <div className="match-actions-right">
                              {lobby.status !== "converted" && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => handleToggleLobbyStatus(lobby)}
                                >
                                  {lobby.status === "open" ? (
                                    <>
                                      <Lock size={14} /> 關閉報名
                                    </>
                                  ) : (
                                    <>
                                      <Unlock size={14} /> 重開報名
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-danger-ghost btn-sm"
                                onClick={() => handleDeleteLobby(lobby.id)}
                              >
                                <Trash2 size={14} />
                                刪除
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
