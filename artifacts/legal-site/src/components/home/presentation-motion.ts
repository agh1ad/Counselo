import { createContext, useEffect, useState } from "react";

export const PresentationMotion = createContext(false);
const preference = "counselo-home-motion";

export function usePresentationMotion() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    // The presentation starts on unless the visitor paused it in this tab.
    try { setEnabled(sessionStorage.getItem(preference) !== "off"); } catch { /* Private browsing */ }
  }, []);
  function toggle() {
    try { sessionStorage.setItem(preference, enabled ? "off" : "on"); } catch { /* Use in-memory state */ }
    setEnabled(!enabled);
  }
  return { enabled, toggle };
}
