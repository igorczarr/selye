"use client";

import { useSyncExternalStore } from "react";

const MOBILE_QUERY = "(max-width: 1023px)";
const COMPACT_QUERY = "(max-width: 389px)";

function subscribeMedia(query: string, callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia(query);
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
  }
  mq.addListener(callback);
  return () => mq.removeListener(callback);
}

const subscribeMobile = (cb: () => void) => subscribeMedia(MOBILE_QUERY, cb);
const subscribeCompact = (cb: () => void) => subscribeMedia(COMPACT_QUERY, cb);

const getMobileSnapshot = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(MOBILE_QUERY).matches;

const getCompactSnapshot = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(COMPACT_QUERY).matches;

const getServerSnapshot = () => false;

export function useViewport(): { isMobile: boolean; isCompactPhone: boolean } {
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerSnapshot
  );
  const isCompactPhone = useSyncExternalStore(
    subscribeCompact,
    getCompactSnapshot,
    getServerSnapshot
  );

  return { isMobile, isCompactPhone };
}
