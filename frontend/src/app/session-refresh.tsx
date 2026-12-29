"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function SessionRefresh() {
  const router = useRouter();
  const started = useRef(false);
  const [unavailable, setUnavailable] = useState(false);

  const refresh = useCallback(async () => {
    setUnavailable(false);
    try {
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        cache: "no-store",
      });
      if (response.ok || response.status === 401) {
        router.refresh();
        return;
      }
      setUnavailable(true);
    } catch {
      setUnavailable(true);
    }
  }, [router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void refresh();
  }, [refresh]);

  if (!unavailable) {
    return <p className="session-refresh-notice" role="status">Actualisation de ta session…</p>;
  }

  return (
    <p className="session-refresh-notice" role="alert">
      Ta session n’a pas pu être actualisée. Vérifie ta connexion puis{" "}
      <button type="button" onClick={() => void refresh()}>réessaie</button>.
    </p>
  );
}
