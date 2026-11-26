import { useIsBreakpoint } from "@/hooks/use-is-breakpoint"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  return useIsBreakpoint("max", MOBILE_BREAKPOINT)
}
