import ActivityTable from '../components/ActivityTable';

export default function AuditLog() {
  return (
    <>
      <h2 className="page-title">Audit trail</h2>
      <p className="muted">Every change made in the platform, newest first (last 300).</p>
      <ActivityTable url="/audit" showDeal />
    </>
  );
}