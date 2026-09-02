import { useEffect, useState } from "react";
import { CloudOff, Radio } from "lucide-react";
import { cn } from "@/lib/utils";

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  useEffect(() => {
    const updateStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => { window.removeEventListener("online", updateStatus); window.removeEventListener("offline", updateStatus); };
  }, []);
  return isOnline;
}

export function NetworkIndicator({ compact = false }) {
  const isOnline = useNetworkStatus();
  return <div className={cn("flex items-center gap-2 text-xs font-medium", isOnline ? "text-success" : "text-warning", compact && "justify-center")}>
    {isOnline ? <Radio className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
    {!compact && <span>{isOnline ? "Online" : "Offline mode"}</span>}
  </div>;
}

export default function OfflineNotice() {
  const isOnline = useNetworkStatus();
  if (isOnline) return null;
  return <div role="status" className="sticky top-0 z-30 border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-xs font-medium text-warning">Offline mode: showing saved and baseline safety intelligence. New reports will need a connection.</div>;
}
