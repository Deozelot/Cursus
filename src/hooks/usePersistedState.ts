import { useState, useEffect } from 'react';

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
    localStorage.setItem(key, serialize(state));
  // serialize is a stable inline fn at call site — key and serialize intentionally stable
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, state]);

  return [state, setState];
}
