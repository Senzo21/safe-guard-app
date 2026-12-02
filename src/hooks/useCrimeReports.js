import { createContext, createElement, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/api/firebase";
import { firestoreApi } from "@/api/firestore";

const CrimeReportsContext = createContext(null);

export function CrimeReportsProvider({ children }) {
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let unsubscribeReports = null;
    let active = true;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeReports?.();
      unsubscribeReports = null;
      if (!active) return;
      setReports([]);
      setError(null);
      if (!user) {
        setError(Object.assign(new Error("Sign in to load crime reports."), { code: "auth/unauthenticated" }));
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      unsubscribeReports = firestoreApi.crimeReports.subscribeInsights(
        (nextReports) => {
          if (!active) return;
          setReports(nextReports);
          setIsLoading(false);
          setError(null);
        },
        (nextError) => {
          if (!active) return;
          setError(nextError);
          setIsLoading(false);
        },
      );
    }, (authError) => {
      if (!active) return;
      setError(authError);
      setIsLoading(false);
    });

    return () => {
      active = false;
      unsubscribeReports?.();
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  return createElement(CrimeReportsContext.Provider, { value: { reports, isLoading, error, now } }, children);
}

export default function useCrimeReports() {
  const context = useContext(CrimeReportsContext);
  if (!context) throw new Error("useCrimeReports must be used within CrimeReportsProvider");
  return context;
}
