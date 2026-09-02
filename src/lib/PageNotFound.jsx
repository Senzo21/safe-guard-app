import { Link, useLocation } from "react-router-dom";
import { Home, MapPinned } from "lucide-react";

export default function PageNotFound() {
  const location = useLocation();
  const pageName = location.pathname.substring(1) || "this page";
  return <main className="flex min-h-[100svh] items-center justify-center bg-background p-5">
    <section className="w-full max-w-md rounded-xl border border-primary/25 bg-card p-7 text-center shadow-xl sm:p-9">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/20"><MapPinned className="h-7 w-7" /></div>
      <p className="text-xs font-bold uppercase tracking-wide text-primary">Navigation</p>
      <h1 className="mt-2 text-5xl font-bold text-foreground">404</h1>
      <h2 className="mt-3 text-xl font-semibold text-foreground">Page not found</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The route <span className="font-medium text-foreground">{pageName}</span> is not available in SafeGuard.</p>
      <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"><Home className="h-4 w-4" /> Return to dashboard</Link>
    </section>
  </main>;
}
