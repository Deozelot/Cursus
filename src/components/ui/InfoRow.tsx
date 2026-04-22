interface InfoRowProps {
  label: string;
  value: string;
}

export default function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span className="info-row-label" style={{ fontSize: 13 }}>{label}</span>
      <span className="info-row-value" style={{ fontSize: 13, fontWeight: 700 }}>{value}</span>
    </div>
  );
}
