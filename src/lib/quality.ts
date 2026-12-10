export type Quality = "high" | "medium" | "low";

/** Picks a graphics profile once. Override with ?quality=low|medium|high. */
function detect(): Quality {
  const q = new URLSearchParams(location.search).get("quality");
  if (q === "high" || q === "medium" || q === "low") return q;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const small = Math.min(innerWidth, innerHeight) < 600;
  if (nav.connection?.saveData || cores <= 2 || mem <= 2) return "low";
  if (small || cores <= 4 || mem <= 4) return "medium";
  return "high";
}

export const quality: Quality = detect();
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const Q = {
  high: { dpr: 2, florets: 1500, shadows: true, dust: 180, garden: 7, grass: 900 },
  medium: { dpr: 1.5, florets: 900, shadows: true, dust: 90, garden: 5, grass: 450 },
  low: { dpr: 1, florets: 480, shadows: false, dust: 40, garden: 3, grass: 180 },
}[quality];

export const store = {
  get<T>(k: string): T | null {
    try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; }
  },
  set(k: string, v: unknown) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ }
  },
};
