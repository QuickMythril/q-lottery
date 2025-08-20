export default function LotteryCardSkeleton() {
  return (
    <div
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: 8,
        padding: 8,
        display: 'grid',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="skeleton" style={{ width: '40%', height: 14 }} />
        <div className="skeleton" style={{ width: 60, height: 22 }} />
      </div>
      <div className="skeleton" style={{ width: '80%', height: 12 }} />
      <div className="skeleton" style={{ width: '60%', height: 12 }} />
      <div className="skeleton" style={{ width: '50%', height: 12 }} />
    </div>
  );
}
