"use client";

import { useEffect, useState } from "react";
import { getVisitorLabGames } from "@/services/track.service";
import type { ApiResult } from "@/types/api.types";
import type { VisitorLabGame } from "@/types/tracking.types";

export function useVisitorLabGames(exhibitId: number) {
  const [loaded, setLoaded] = useState<{ exhibitId: number; result: ApiResult<VisitorLabGame[]> } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void getVisitorLabGames(exhibitId, controller.signal).then(result => {
      if (!controller.signal.aborted) setLoaded({ exhibitId, result });
    });
    return () => controller.abort();
  }, [exhibitId, attempt]);

  function retry() {
    setLoaded(null);
    setAttempt(current => current + 1);
  }

  return { result: loaded?.exhibitId === exhibitId ? loaded.result : null, retry };
}
