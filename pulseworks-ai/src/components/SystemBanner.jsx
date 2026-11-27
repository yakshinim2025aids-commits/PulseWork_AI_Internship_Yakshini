import { useEffect, useState } from "react";
import { env } from "../config/env.js";

/** Live banner: environment, version, connectivity, clock. Dismissible. */
export default function SystemBanner() {
  const [now, setNow] = useState(new Date());
  const [online, setOnline] = useState(navigator.onLine);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      clearInterval(tick);
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  if (!open) return null;

  const tone = !online ? "offline" : env.appEnv === "production" ? "prod" : "dev";

  return (
    <div className={`banner banner-${tone}`} role="status">
      <span className="banner-dot" aria-hidden="true" />
      <strong>{env.appEnv}</strong>
      <span>v{env.version}</span>
      <span className="banner-msg">
        {online ? env.bannerMessage : "You are offline. Changes stay local until you reconnect."}
      </span>
      <time className="banner-time">{now.toLocaleTimeString()}</time>
      <button className="banner-close" onClick={() => setOpen(false)} aria-label="Dismiss banner">
        ×
      </button>
    </div>
  );
}
