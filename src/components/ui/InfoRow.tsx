interface InfoRowProps {
  label: string;
  value: string;
}

export default function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.45 }}>
      <span className="info-row-label" style={{ fontSize: 'var(--text-sm)' }}>{label}</span>
      <span className="info-row-value" style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>{value}</span>
    </div>
  );
}
