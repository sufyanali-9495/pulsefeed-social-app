export default function PostSkeleton() {
  return (
    <div className="card" style={{ padding: 18 }} aria-hidden="true">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div className="skeleton-circle" />
        <div style={{ flex: 1 }}>
          <div className="skeleton-line" style={{ width: '34%', marginBottom: 8 }} />
          <div className="skeleton-line" style={{ width: '18%', height: 10 }} />
        </div>
      </div>
      <div className="skeleton-line" style={{ width: '92%', marginTop: 14 }} />
      <div className="skeleton-line" style={{ width: '68%', marginTop: 8 }} />
      <div className="skeleton-block" />
    </div>
  );
}
