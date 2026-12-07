"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { onReturn } from "./conversations/on-return";

export function SessionControls() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const { data, error } = await authClient.getSession();
        if (active && !error && !data) router.replace("/sign-in");
      } catch { /* A temporary outage must not pretend to be a logout. */ }
    };
    void refresh();
    // No timer: a check every five minutes would keep the database awake for as long as a tab
    // stays open. Every request is authorized on the server, and returning to the tab renews.
    const stop = onReturn(() => void refresh(), 60_000);
    return () => { active = false; stop(); };
  }, [router]);
  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign out failed");
      router.replace("/workspace");
      router.refresh();
    } catch { setFailed(true); setPending(false); }
  }
  return <div>
    <button className="text-button" onClick={signOut} disabled={pending}>{pending ? "Signing out…" : "Sign out"}</button>
    {failed && <p className="inline-error" role="alert">Couldn’t sign out. Try again.</p>}
  </div>;
}
