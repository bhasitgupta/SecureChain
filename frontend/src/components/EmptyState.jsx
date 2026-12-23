import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, message = 'No records found', description }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '48px 24px',
      textAlign: 'center',
    }}>
      <Icon size={36} strokeWidth={1.4} aria-hidden="true" style={{ marginBottom: 12, color: 'var(--color-slate-400)' }} />
      <p style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 4 }}>{message}</p>
      {description && <p style={{ fontSize: '0.9rem', maxWidth: 440, color: 'var(--text-secondary)' }}>{description}</p>}
    </div>
  );
}
