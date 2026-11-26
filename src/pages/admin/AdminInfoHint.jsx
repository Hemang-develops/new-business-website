import { CircleAlert } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";

const AdminInfoHint = ({ text }) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <button
        type="button"
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[var(--site-text-muted)] transition hover:text-[var(--site-brand-primary-text)]"
        aria-label={text}
      >
        <CircleAlert className="h-3.5 w-3.5" />
      </button>
    </TooltipTrigger>
    <TooltipContent side="top" sideOffset={8} className="max-w-sm bg-[var(--site-surface)] text-[var(--site-text)]">
      {text}
    </TooltipContent>
  </Tooltip>
);

export default AdminInfoHint;
