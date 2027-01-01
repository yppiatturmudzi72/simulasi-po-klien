import { Head, router, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import { rp } from '@/lib/format';
import type { Approval, SharedProps } from '@/types';

export default function Approvals({ approvals }: { approvals: Approval[] }) {
  const { auth } = usePage<SharedProps>().props;
  const canApprove = auth.user?.permissions.approve ?? false;

  return (
    <AppShell title="Inbox Approval Berjenjang">
      <Head title="Inbox Approval" />
      <div className="space-y-3">
        {!canApprove && (
          <div className="p-3 text-xs bg-[var(--warning-bg)] text-[var(--warning)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
            Peran <strong>{auth.user?.title}</strong> hanya memiliki akses baca. Gunakan dropdown Peran di atas untuk mencoba approval sebagai Direktur/PM.
          </div>
        )}
        {approvals.map((a) => (
          <article key={a.id} className="theme-card p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 font-mono-code font-semibold bg-[var(--secondary-container)] text-[var(--secondary)]" style={{ borderRadius: 'var(--radius-ctl)' }}>{a.doc_type}</span>
                <span className="font-mono-code font-bold">{a.doc_ref}</span>
                <span className="px-2 py-0.5 font-semibold bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>{a.status}</span>
                <span className={`px-2 py-0.5 font-mono-code ${a.sla_urgent && a.status === 'PENDING' ? 'bg-[var(--warning-bg)] text-[var(--warning)]' : 'bg-[var(--surface-low)] text-[var(--on-surface-var)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                  SLA {a.sla_label}
                </span>
              </div>
              <div className="text-sm font-bold">{a.title}</div>
              <div className="text-[var(--on-surface-var)]">
                {a.tier} · Dampak RAB +{a.rab_impact_pct}%
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="font-mono-code text-sm font-bold">{rp(a.amount)}</div>
              {a.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => router.post('/reminders', {
                    channel: 'WHATSAPP',
                    entity_type: 'Approval',
                    entity_ref: a.doc_ref,
                    recipient: a.tier,
                    message: `Pengingat SLA approval ${a.doc_ref} (${a.title}) sebesar ${rp(a.amount)}.`,
                  }, { preserveScroll: true })}
                  className="px-2.5 py-1.5 theme-btn-outline text-[11px]"
                >
                  Ingatkan WA
                </button>
              )}
              {a.status === 'PENDING' && canApprove && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => router.post(`/approvals/${a.id}/decide`, { decision: 'REVISION' })} className="px-3 py-1.5 theme-btn-outline">
                    Minta Revisi
                  </button>
                  <button type="button" onClick={() => router.post(`/approvals/${a.id}/decide`, { decision: 'APPROVED' })} className="px-3 py-1.5 theme-btn-primary">
                    Setujui
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
