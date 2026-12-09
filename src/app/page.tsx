import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import BadmintonApp from "@/components/BadmintonApp";

async function AuthShell() {
  await connection();
  const user = await getCurrentUser();
  return <BadmintonApp initialUser={user} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            color: "var(--text-secondary)",
          }}
        >
          載入中...
        </div>
      }
    >
      <AuthShell />
    </Suspense>
  );
}
