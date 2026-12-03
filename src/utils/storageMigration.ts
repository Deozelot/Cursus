/**
 * Before multi-plan support, progress was stored under un-namespaced keys and
 * always belonged to plan 2026-20. Move it to that plan's namespaced keys so
 * existing users keep their taken / in-progress courses.
 */
export function migrateLegacyStorage(): void {
  try {
    for (const name of ['takenIds', 'currentIds']) {
      const legacyKey = `cursus:${name}`;
      const legacy = localStorage.getItem(legacyKey);
      if (legacy === null) continue;
      const newKey = `cursus:2026-20:${name}`;
      if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, legacy);
      localStorage.removeItem(legacyKey);
    }
  } catch {
    /* storage unavailable (private mode, blocked) — nothing to migrate */
  }
}
