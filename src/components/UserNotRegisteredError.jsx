import { AlertTriangle, CircleHelp, LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export default function UserNotRegisteredError() {
  const { logout } = useAuth();
  return <main className="flex min-h-[100svh] items-center justify-center bg-background p-5">
    <section className="w-full max-w-md rounded-xl border border-warning/30 bg-card p-6 text-center shadow-xl sm:p-8">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-lg border border-warning/30 bg-warning/10 text-warning"><AlertTriangle className="h-7 w-7" /></div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-warning">Account access</p>
      <h1 className="text-2xl font-bold text-foreground">Access restricted</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">This account is not registered to use SafeGuard. Contact an administrator to request access.</p>
      <div className="mt-6 rounded-lg border border-border bg-secondary/45 p-4 text-left text-sm text-muted-foreground">
        <div className="mb-2 flex items-center gap-2 font-medium text-foreground"><CircleHelp className="h-4 w-4 text-primary" /> Next steps</div>
        <ul className="space-y-1.5 pl-5 marker:text-primary">
          <li>Confirm you used the correct account.</li>
          <li>Ask an administrator to grant access.</li>
          <li>Sign out and try another account.</li>
        </ul>
      </div>
      <button type="button" onClick={logout} className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"><LogOut className="h-4 w-4" /> Sign out</button>
    </section>
  </main>;
}
