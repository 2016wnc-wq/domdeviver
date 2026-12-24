import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { needsNewVisit } from "@/lib/visits";

// The token is a write-only capability, not an identity or an access credential.
export function useVisitTracking() {
  useEffect(() => {
    let disposed = false;
    let initialized = false;
    let owner: string | null = null;
    let token = "";
    let lastSeen = Date.now();
    let visibleSince: number | null = document.visibilityState === "visible" ? Date.now() : null;
    let queue = Promise.resolve();
    const storageKey = "dom-visit-session";

    function persist() {
      try { sessionStorage.setItem(storageKey, JSON.stringify({ token, owner, lastSeen })); } catch { /* memory-only fallback */ }
    }

    function rotate() { token = crypto.randomUUID(); lastSeen = Date.now(); persist(); }

    function send(seconds: number) {
      if (!initialized || disposed) return;
      const stamp = Date.now();
      if (needsNewVisit(owner, owner, lastSeen, stamp)) { rotate(); seconds = 0; }
      lastSeen = stamp;
      persist();
      const sentToken = token;
      const sentOwner = owner;
      queue = queue.then(async () => {
        if (disposed || owner !== sentOwner) return;
        const { data, error } = await supabase.rpc("record_visit", { _token: sentToken, _active_seconds: seconds });
        if (!error && data === false && token === sentToken && owner === sentOwner && !disposed) {
          rotate();
          await supabase.rpc("record_visit", { _token: token, _active_seconds: 0 });
        }
      }).catch(() => { /* tracking never interrupts shopping */ });
    }

    function identify(nextOwner: string | null) {
      if (disposed) return;
      if (!initialized) {
        try {
          const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as { token?: string; owner?: string | null; lastSeen?: number } | null;
          if (saved && typeof saved.token === "string" && /^[0-9a-f-]{36}$/i.test(saved.token) && typeof saved.lastSeen === "number" && !needsNewVisit(saved.owner ?? null, nextOwner, saved.lastSeen, Date.now())) {
            token = saved.token; lastSeen = saved.lastSeen;
          }
        } catch { /* corrupt storage starts a fresh visit */ }
        owner = nextOwner;
        if (!token) rotate();
        initialized = true;
      } else if (owner !== nextOwner) {
        owner = nextOwner; rotate();
      } else return;
      visibleSince = document.visibilityState === "visible" ? Date.now() : null;
      send(0);
    }

    function tick() {
      if (visibleSince === null || !initialized) return;
      const now = Date.now();
      const seconds = Math.min(60, Math.max(0, Math.floor((now - visibleSince) / 1000)));
      visibleSince = now;
      send(seconds);
    }

    function visibility() {
      if (document.visibilityState === "hidden") { tick(); visibleSince = null; }
      else { visibleSince = Date.now(); send(0); }
    }

    const { data } = supabase.auth.onAuthStateChange((_event, session) => identify(session?.user.id ?? null));
    void supabase.auth.getSession().then(({ data: session }) => { if (!initialized) identify(session.session?.user.id ?? null); }).catch(() => identify(null));
    const interval = window.setInterval(tick, 30000);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", tick);
    return () => {
      disposed = true;
      clearInterval(interval);
      data.subscription.unsubscribe();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", tick);
    };
  }, []);
}