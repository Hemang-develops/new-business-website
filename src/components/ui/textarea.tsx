import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-24 w-full rounded-xl border border-[var(--site-border)] bg-[var(--site-background)]/30 px-4 py-3 text-sm text-[var(--site-text-muted)] shadow-sm outline-none transition placeholder:text-[var(--site-text-muted)] focus-visible:border-[var(--site-brand-primary)] focus-visible:ring-2 focus-visible:ring-[var(--site-brand-primary)]/30 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
