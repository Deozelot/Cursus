import { useState, useEffect } from 'react';

/**
 * Drop-in replacement for useState that mirrors the value to localStorage.
 *
 * The initial value is read synchronously from localStorage so there is no
 * flash of the default. `serialize` / `deserialize` let the caller own the
 * wire format and apply domain-specific validation on load (e.g. filtering
 * stale course IDs out of a stored Set).
 *
 * `serialize` is intentionally excluded from the useEffect dependency array:
 * it is always a stable inline arrow at the call site and never changes.
 * Including it would require the caller to memoize it; excluding it is safe
 * because a changed serializer cannot make the stored value wrong — only the
 * next state update matters, and that always uses the current closure.
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T,
  serialize: (value: T) => string,
  deserialize: (raw: string) => T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) return deserialize(raw);
    } catch { /* ignore corrupt data */ }
    return defaultValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, serialize(state));
    } catch { /* storage full or unavailable — keep working in memory */ }
  // serialize is a stable inline fn at call site — key and serialize intentionally stable
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, state]);

  return [state, setState];
}
