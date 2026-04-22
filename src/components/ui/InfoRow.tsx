interface InfoRowProps {
  label: string;
  value: string;
  accent?: string;
  mono?: boolean;
}

export default function InfoRow({ label, value, accent, mono = false }: InfoRowProps) {
  return (
    <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.45 }}>
      <span className="info-row-label" style={{ fontSize: 'var(--text-sm)', color: 'var(--text-soft)' }}>{label}</span>
      <span
        className="info-row-value"
        style={{
          fontSize: 14,
          fontWeight: 700,
          color: accent ?? 'var(--text-main)',
          fontFamily: mono ? 'monospace' : undefined,
        }}
      >
        {value}
      </span>
    </div>
  );
}
