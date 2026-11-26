import throttle from "lodash.throttle"

import { useUnmount } from "@/hooks/use-unmount"
import { useEffect, useMemo, useRef } from "react"

interface ThrottleSettings {
  leading?: boolean | undefined
  trailing?: boolean | undefined
}

const defaultOptions: ThrottleSettings = {
  leading: false,
  trailing: true,
}

/**
 * A hook that returns a throttled callback function.
 *
 * @param fn The function to throttle
 * @param wait The time in ms to wait before calling the function
 * @param options The throttle options
 */
export function useThrottledCallback<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
  wait = 250,
  options: ThrottleSettings = defaultOptions
) {
  const callbackRef = useRef(fn)
  useEffect(() => {
    callbackRef.current = fn
  }, [fn])

  const handler = useMemo(() => throttle(
    // Lodash calls this later from an event; it always reads the latest committed callback.
    // eslint-disable-next-line react-hooks/refs
    (...args: Args) => callbackRef.current(...args),
    wait,
    { leading: options.leading, trailing: options.trailing }
  ), [wait, options.leading, options.trailing])

  useUnmount(() => {
    handler.cancel()
  })

  return handler
}

export default useThrottledCallback
