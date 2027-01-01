import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppShell from '@/Layouts/AppShell';
import GlassIcon, { type GlassIconName } from '@/Components/GlassIcon';
import { fmtDate, rp, rpCompact } from '@/lib/format';
import type { Approval, FinanceSnapshot, Project, PurchaseOrder, SharedProps } from '@/types';

interface Props {
  projects: Project[];
  activeProject: Project | null;
  purchaseOrders: PurchaseOrder[];
  approvals: Approval[];
  overheads: Array<{ id: number; code: string; category: string; description: string; amount: number; is_paid: boolean }>;
  cashAdvances: Array<{ id: number; num: string; merchant: string; description: string; amount: number }>;
  clientPayments: Array<{ id: number; receipt_number: string; termin_label: string; amount: number; tx_date: string }>;
  finance: FinanceSnapshot | null;
}

const STAGES: Array<{ id: number; label: string; glass: GlassIconName }> = [
  { id: 1, label: '1. PO Masuk & RAB', glass: 'rab-budget' },
  { id: 2, label: '2. PR / PO Vendor', glass: 'po-order' },
  { id: 3, label: '3. Approval', glass: 'approval-sign' },
  { id: 4, label: '4. GRN / BAST / Log', glass: 'field-grn' },
  { id: 5, label: '5. Keuangan & Pajak', glass: 'tax-efaktur' },
];

export default function Workspace({
  projects, activeProject, purchaseOrders, approvals, overheads, cashAdvances, clientPayments, finance,
}: Props) {
  const { auth, ui } = usePage<SharedProps>().props;
  const [stage, setStage] = useState(1);

  const canFin = auth.user?.permissions.view_financials ?? false;
  const usedDpp = purchaseOrders.filter((p) => p.status !== 'REJECTED').reduce((s, p) => s + (p.dpp_total ?? 0), 0);
  const ovhTotal = overheads.reduce((s, o) => s + o.amount, 0);
  const kasTotal = cashAdvances.reduce((s, k) => s + k.amount, 0);
  const paidTermin = clientPayments.reduce((s, c) => s + c.amount, 0);

  return (
    <AppShell title="Workspace Proyek (5 Tahap)">
      <Head title="Workspace Proyek" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Project Selector Sidebar */}
        <aside className="lg:col-span-3 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--on-surface-var)] px-1">
            Daftar Perusahaan (PO Masuk)
          </div>
          {projects.map((prj) => {
            const active = activeProject?.id === prj.id;
            const c = rpCompact(canFin ? prj.contract_value : null);
            return (
              <button
                key={prj.id}
                type="button"
                onClick={() => router.get('/workspace', { project: prj.id }, { preserveScroll: true })}
                className={`w-full text-left p-3.5 border transition-colors ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--surface-card)] ring-1 ring-[var(--primary)]'
                    : 'border-[var(--outline-var)] bg-[var(--surface-card)] hover:border-[var(--outline)]'
                }`}
                style={{ borderRadius: 'var(--radius-card)' }}
              >
                <div className="font-mono-code text-[11px] text-[var(--on-surface-var)]">{prj.code}</div>
                <div className="text-xs font-bold mt-0.5">{prj.client_name}</div>
                <div className="text-[11px] text-[var(--on-surface-var)] truncate">{prj.project_name}</div>
                <div className="text-xs font-mono-code font-semibold mt-1.5" title={c.full}>
                  {c.prefix ? `${c.prefix} ${c.main}` : c.main}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right 5-Stage Progress Workspace */}
        <section className="lg:col-span-9 space-y-4 min-w-0">
          {activeProject && (
            <div className="theme-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-mono-code text-xs text-[var(--on-surface-var)]">
                    {activeProject.code} · {activeProject.client_po_number || '-'}
                  </div>
                  <h2 className="font-display text-2xl font-bold">{activeProject.client_name}</h2>
                  <p className="text-xs text-[var(--on-surface-var)]">{activeProject.project_name}</p>
                </div>
                <Link href="/purchase-orders" className="px-3.5 py-2 text-xs theme-btn-primary">
                  Buat PR / PO Baru
                </Link>
              </div>

              {/* 5-Stage Progress Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="tablist" aria-label="Tahapan proyek">
                {STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    role="tab"
                    aria-selected={stage === st.id}
                    onClick={() => setStage(st.id)}
                    className={`px-3 py-2 text-[11px] font-semibold border text-left transition-colors flex items-center gap-2 ${
                      stage === st.id
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                        : 'bg-[var(--surface-low)] text-[var(--on-surface)] border-[var(--outline-var)] hover:border-[var(--outline)]'
                    }`}
                    style={{ borderRadius: 'var(--radius-ctl)' }}
                  >
                    {ui.theme === 'glass' && <GlassIcon name={st.glass} size={22} />}
                    <span className="leading-tight">{st.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stage Panels */}
          {stage === 1 && activeProject && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="theme-card p-4 space-y-1">
                <div className="text-[11px] uppercase text-[var(--on-surface-var)] font-semibold">Nilai Kontrak</div>
                <div className="kpi-num" title={rp(canFin ? activeProject.contract_value : null)}>
                  <span className="kpi-rp">{canFin ? 'Rp' : ''}</span>
                  <span>{canFin ? rpCompact(activeProject.contract_value).main : 'Tersembunyi'}</span>
                </div>
              </div>
              <div className="theme-card p-4 space-y-1">
                <div className="text-[11px] uppercase text-[var(--on-surface-var)] font-semibold">Pagu RAB</div>
                <div className="kpi-num">
                  <span className="kpi-rp">{canFin ? 'Rp' : ''}</span>
                  <span>{canFin ? rpCompact(activeProject.rab_limit).main : 'Tersembunyi'}</span>
                </div>
              </div>
              <div className="theme-card p-4 space-y-1">
                <div className="text-[11px] uppercase text-[var(--on-surface-var)] font-semibold">Termin Diterima</div>
                <div className="kpi-num">
                  <span className="kpi-rp">{canFin ? 'Rp' : ''}</span>
                  <span>{canFin ? rpCompact(paidTermin).main : 'Tersembunyi'}</span>
                </div>
              </div>
              <div className="sm:col-span-3 theme-card p-4 space-y-2.5 text-xs">
                {(() => {
                  const pct = canFin && activeProject.rab_limit > 0 ? Math.min(Math.round((usedDpp / activeProject.rab_limit) * 100), 100) : 0;
                  const cls = pct >= 95 ? 'bg-[var(--error-bg)] text-[var(--error)]' : pct >= 80 ? 'bg-[var(--warning-bg)] text-[var(--warning)]' : 'bg-[var(--success-bg)] text-[var(--success)]';
                  const bar = pct >= 95 ? 'var(--error)' : pct >= 80 ? 'var(--warning)' : 'var(--primary)';
                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">Rincian Biaya Terkomitmen &amp; Alert RAB</span>
                        {canFin && <span className={`px-2 py-0.5 text-[10px] font-bold ${cls}`} style={{ borderRadius: 'var(--radius-ctl)' }}>Serapan {pct}% {pct >= 95 ? '· KRITIS' : pct >= 80 ? '· WASPADA' : '· AMAN'}</span>}
                      </div>
                      {canFin && (
                        <div className="h-2.5 w-full bg-[var(--surface-low)] border border-[var(--outline-var)] overflow-hidden" style={{ borderRadius: 'var(--radius-ctl)' }}>
                          <div className="h-full" style={{ width: `${pct}%`, background: bar }} />
                        </div>
                      )}
                    </>
                  );
                })()}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[var(--on-surface-var)]">PO Vendor (DPP)</div>
                    <div className="font-mono-code font-bold mt-0.5">{canFin ? rp(usedDpp) : 'Disembunyikan'}</div>
                  </div>
                  <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[var(--on-surface-var)]">Overhead Proyek</div>
                    <div className="font-mono-code font-bold mt-0.5">{canFin ? rp(ovhTotal) : 'Disembunyikan'}</div>
                  </div>
                  <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[var(--on-surface-var)]">Kasbon Lapangan</div>
                    <div className="font-mono-code font-bold mt-0.5">{canFin ? rp(kasTotal) : 'Disembunyikan'}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {stage === 2 && (
            <div className="theme-card overflow-hidden">
              <div className="p-4 border-b border-[var(--outline-var)] flex justify-between items-center">
                <h3 className="font-semibold text-sm">Daftar PR &amp; PO Proyek Ini</h3>
                <Link href="/purchase-orders" className="text-xs font-semibold underline text-[var(--primary)]">Kelola / Buat Baru</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                    <tr>
                      <th className="p-3">Nomor</th>
                      <th className="p-3">Vendor</th>
                      <th className="p-3">Tipe</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Grand Total</th>
                      <th className="p-3 text-right">Aksi 1-Klik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline-var)]">
                    {purchaseOrders.map((po) => (
                      <tr key={po.id}>
                        <td className="p-3 font-mono-code font-semibold">{po.po_number}</td>
                        <td className="p-3">{po.vendor?.name ?? '-'}</td>
                        <td className="p-3 font-mono-code">{po.po_type}</td>
                        <td className="p-3">{po.status}</td>
                        <td className="p-3 text-right font-mono-code">{rp(po.grand_total)}</td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1.5">
                            <button type="button" onClick={() => router.post(`/purchase-orders/${po.id}/duplicate`)} className="px-2 py-1 theme-btn-outline text-[11px]">Duplikat</button>
                            <a href={`/purchase-orders/${po.id}/print`} target="_blank" rel="noopener" className="px-2 py-1 theme-btn-outline text-[11px]">PDF</a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {stage === 3 && (
            <div className="space-y-3">
              {approvals.map((a) => (
                <div key={a.id} className="theme-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-mono-code font-semibold">{a.doc_ref} · {a.tier}</div>
                    <div className="font-semibold mt-0.5">{a.title}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code font-bold">{canFin ? rp(a.amount) : '-'}</span>
                    {a.status === 'PENDING' && auth.user?.permissions.approve ? (
                      <button
                        type="button"
                        onClick={() => router.post(`/approvals/${a.id}/decide`, { decision: 'APPROVED' })}
                        className="px-3 py-1.5 theme-btn-primary text-xs"
                      >
                        Setujui
                      </button>
                    ) : (
                      <span className="px-2 py-0.5 bg-[var(--surface-low)] font-semibold">{a.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {stage === 4 && (
            <div className="theme-card p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Penerimaan Barang (GRN), BAST &amp; Log Kerja</h3>
                <Link href="/receiving" className="underline font-semibold text-[var(--primary)]">Buka Form GRN/BAST</Link>
              </div>
              {purchaseOrders.map((po) => (
                <div key={po.id} className="p-3 bg-[var(--surface-low)] space-y-1.5" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  <div className="flex justify-between font-mono-code font-semibold">
                    <span>{po.po_number} · {po.vendor?.name}</span>
                    <span>BAST 1: {po.bast1_approved ? 'Selesai' : 'Belum'}</span>
                  </div>
                  {(po.receipts ?? []).map((r) => (
                    <div key={r.id} className="text-[var(--on-surface-var)]">{fmtDate(r.received_date)} · {r.receipt_number}: {r.qty_summary}</div>
                  ))}
                  {(po.daily_logs ?? []).map((dl) => (
                    <div key={dl.id} className="text-[var(--on-surface-var)]">{fmtDate(dl.log_date)} · {dl.worker_name} ({dl.worker_count} org): {dl.output_note}</div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {stage === 5 && (
            <div className="theme-card p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-sm">Ringkasan Keuangan &amp; Pajak Proyek</h3>
                <Link href="/finance" className="px-3 py-1.5 theme-btn-primary">Buka 4 Tab Keuangan &amp; Ekspor DJP</Link>
              </div>
              {finance ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[var(--on-surface-var)]">Laba Bersih Proyek</div>
                    <div className="font-mono-code font-bold mt-0.5">{rp(finance.pnl.net_profit)}</div>
                  </div>
                  <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[var(--on-surface-var)]">PPN Masukan (PMK 131)</div>
                    <div className="font-mono-code font-bold mt-0.5">{rp(finance.tax.total_ppn)}</div>
                  </div>
                  <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[var(--on-surface-var)]">Status Jurnal / Neraca</div>
                    <div className="font-semibold text-[var(--success)] mt-0.5">
                      {finance.is_journal_balanced && finance.balance_sheet.is_balanced ? 'Seimbang (Balanced)' : 'Perlu Cek'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-[var(--warning-bg)] text-[var(--warning)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  Data keuangan proyek dibatasi oleh RBAC untuk peran {auth.user?.title}.
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
