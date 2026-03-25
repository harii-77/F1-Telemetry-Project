"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { TelemetrySnapshot, SessionInfo } from "@/lib/types";

const MAX_HISTORY = 120;
const UI_THROTTLE_MS = 3_000; // Only re-render UI every 3 seconds

/**
 * React hook that connects to /api/telemetry SSE and accumulates
 * a sliding window of snapshots for charting.
 *
 * Throttles React state updates to prevent Recharts from choking
 * the browser with continuous re-renders.
 */
export function useTelemetryStream() {
  const [latest, setLatest] = useState<TelemetrySnapshot | null>(null);
  const [history, setHistory] = useState<TelemetrySnapshot[]>([]);
  const [connected, setConnected] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const esRef = useRef<EventSource | null>(null);

  // Buffers — accumulate between throttled flushes
  const bufferRef = useRef<TelemetrySnapshot[]>([]);
  const latestRef = useRef<TelemetrySnapshot | null>(null);
  const lastFlushRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const flush = useCallback(() => {
    const now = Date.now();
    if (now - lastFlushRef.current < UI_THROTTLE_MS) {
      // Schedule a flush for later if not already scheduled
      if (!rafRef.current) {
        rafRef.current = window.setTimeout(() => {
          rafRef.current = null;
          flush();
        }, UI_THROTTLE_MS - (now - lastFlushRef.current));
      }
      return;
    }

    lastFlushRef.current = now;
    const snap = latestRef.current;
    const buffered = bufferRef.current;
    bufferRef.current = [];

    if (snap) {
      setLatest(snap);
    }
    if (buffered.length > 0) {
      setHistory((prev) => {
        const next = [...prev, ...buffered];
        return next.length > MAX_HISTORY ? next.slice(-MAX_HISTORY) : next;
      });
    }
  }, []);

  const connect = useCallback(() => {
    if (esRef.current) return;

    const es = new EventSource("/api/telemetry");
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (event) => {
      try {
        const snap: TelemetrySnapshot = JSON.parse(event.data);

        // Extract session info if present
        if (snap.session) {
          setSessionInfo(snap.session);
        }

        // Buffer — don't trigger React re-render yet
        latestRef.current = snap;
        bufferRef.current.push(snap);
        flush();
      } catch {
        // ignore parse errors
      }
    };

    es.addEventListener("session", (event) => {
      try {
        const info: SessionInfo = JSON.parse((event as MessageEvent).data);
        setSessionInfo(info);
      } catch {
        // ignore
      }
    });

    es.onerror = () => {
      setConnected(false);
      es.close();
      esRef.current = null;
      setTimeout(connect, 3_000);
    };
  }, [flush]);

  useEffect(() => {
    connect();
    return () => {
      esRef.current?.close();
      esRef.current = null;
      if (rafRef.current) clearTimeout(rafRef.current);
    };
  }, [connect]);

  return { latest, history, connected, sessionInfo };
}
