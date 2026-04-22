export const PLAN_SEM_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626',
  '#d97706', '#16a34a', '#0891b2', '#7c3aed',
  '#4f46e5', '#0d9488', '#b45309', '#6d28d9',
];

export function planSemColor(n: number): string {
  return PLAN_SEM_COLORS[(n - 1) % PLAN_SEM_COLORS.length];
}
