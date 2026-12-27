import { createContext, useEffect, useState } from "react";

export const PresentationMotion = createContext(false);
const preference = "counselo-home-motion";

export function usePresentationMotion() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      let choice: string | null = null;
      try { choice = sessionStorage.getItem(preference); } catch { /* Private browsing */ }
      setEnabled(choice === null ? !media.matches : choice === "on");
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  function toggle() {
    try { sessionStorage.setItem(preference, enabled ? "off" : "on"); } catch { /* Use in-memory state */ }
    setEnabled(!enabled);
  }
  return { enabled, toggle };
}
