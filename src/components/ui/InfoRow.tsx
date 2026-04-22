interface InfoRowProps {
  label: string;
  value: string;
}

export default function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
      <span style={{ fontSize: 16, color: '#94a3b8' }}>{label}</span>
      <span style={{ fontSize: 16, color: '#94a3b8', fontWeight: 600 }}>{value}</span>
    </div>
  );
}
