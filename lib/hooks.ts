"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

type Query = Parameters<typeof api>[1] extends infer O ? (O extends { query?: infer Q } ? Q : never) : never;

/** GET com estado de carregamento. `reload()` busca de novo. */
export function useApi<T>(path: string | null, query?: Query) {
  const [state, setState] = useState<{ key?: string; data?: T; error?: string }>({});
  const [tick, setTick] = useState(0);
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : "";

  useEffect(() => {
    if (!path) return;
    let alive = true;
    api<T>(path, { query })
      .then((data) => alive && setState({ key, data }))
      .catch((e: Error) => alive && setState({ key, error: e.message }));
    return () => {
      alive = false;
    };
    // `key` já representa path + query
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const current = state.key === key;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, loading: !!path && !current, reload };
}

/** Executa uma ação de escrita e recarrega o que for preciso. */
export function useAction(...reloads: (() => void)[]) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function run(fn: () => Promise<unknown>, success = "") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      setMessage(success);
      reloads.forEach((r) => r());
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, message };
}
