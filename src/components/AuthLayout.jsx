import React from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { NetworkIndicator } from "@/components/NetworkStatus";

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="auth-shell relative flex min-h-[100svh] items-center justify-center bg-background px-4 py-8 sm:py-10">
      <div className="absolute right-4 top-3 flex items-center gap-2"><NetworkIndicator /><ThemeToggle /></div>
      <div className="w-full max-w-md">
        <div className="mb-7 text-center sm:mb-10">
          <div className="auth-mark mb-4 inline-flex h-14 w-14 items-center justify-center rounded-lg bg-primary">
            <Icon className="w-7 h-7 text-primary-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
        </div>
        <div className="auth-panel rounded-xl border border-border bg-card p-5 shadow-sm sm:p-8">
          {children}
        </div>
        {footer && (
          <p className="text-center text-sm text-muted-foreground mt-6">{footer}</p>
        )}
      </div>
    </div>
  );
}
