import { Head, Link, usePage } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import { rp, rpCompact } from '@/lib/format';
import type { Approval, FinanceSnapshot, Project, PurchaseOrder, SharedProps } from '@/types';

interface Props {
  projects: Project[];
  purchaseOrders: PurchaseOrder[];
  approvals: Approval[];
  finance: FinanceSnapshot | null;
  auditLogs: Array<{ id: number; action: string; description: string; created_at: string; user?: { name: string } }>;
}

export default function Dashboard({ projects, purchaseOrders, approvals, finance, auditLogs }: Props) {
  const { auth } = usePage<SharedProps>().props;
  const canFin = auth.user?.permissions.view_financials ?? false;
  const totalContract = projects.reduce((s, p) => s + p.contract_value, 0);
  const totalRab = projects.reduce((s, p) => s + p.rab_limit, 0);
  const activePos = purchaseOrders.filter((p) => p.doc_kind === 'PO' && p.status !== 'REJECTED');
  const usedDpp = activePos.reduce((s, p) => s + (p.dpp_total ?? 0), 0);
  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;

  const hppMat = finance?.pnl.hpp_material ?? 0;
  const hppSrv = finance?.pnl.hpp_service ?? 0;
  const hppLab = finance?.pnl.hpp_labor ?? 0;
  const hppSum = Math.max(hppMat + hppSrv + hppLab, 1);

  const kpi = (label: string, val: number | null, sub: string) => {
    const f = rpCompact(val);
    return (
      <div className="theme-card p-4 space-y-1.5 min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-var)]">{label}</div>
        <div className="kpi-num" title={f.full}>
          {f.prefix && <span className="kpi-rp">{f.prefix}</span>}
          <span>{f.main}</span>
        </div>
        <div className="text-[11px] text-[var(--on-surface-var)] truncate">{sub}</div>
      </div>
    );
  };

  return (
    <AppShell title="Ringkasan Pengadaan & RAB">
      <Head title="Ringkasan" />
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpi('Nilai Kontrak Proyek', canFin ? totalContract : null, `${projects.length} proyek aktif`)}
          {kpi('Total Pagu RAB', canFin ? totalRab : null, 'Terkendali Hard-Lock')}
          {kpi('Realisasi PO (DPP)', canFin ? usedDpp : null, `${purchaseOrders.length} dokumen PO/PR`)}
          {kpi('Saldo Kas & Bank', finance ? finance.ending_cash : null, `${pendingCount} menunggu approval`)}
        </div>

        {/* Executive Charts & Smart RAB Alerts (80% / 95%) */}
        {canFin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 theme-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">Realisasi PO vs Pagu RAB (Alert 80% / 95%)</h2>
                <span className="text-[11px] font-mono-code text-[var(--on-surface-var)]">Otomatis dari PO aktif</span>
              </div>
              <div className="space-y-4 text-xs">
                {projects.map((prj) => {
                  const used = activePos.filter((p) => p.project_id === prj.id).reduce((s, p) => s + (p.dpp_total ?? 0), 0);
                  const pct = prj.rab_limit > 0 ? Math.min(Math.round((used / prj.rab_limit) * 100), 100) : 0;
                  const alert = pct >= 95 ? { lbl: 'KRITIS (>=95%)', cls: 'bg-[var(--error-bg)] text-[var(--error)]', bar: 'var(--error)' }
                    : pct >= 80 ? { lbl: 'WASPADA (>=80%)', cls: 'bg-[var(--warning-bg)] text-[var(--warning)]', bar: 'var(--warning)' }
                    : { lbl: 'AMAN', cls: 'bg-[var(--success-bg)] text-[var(--success)]', bar: 'var(--primary)' };
                  return (
                    <div key={prj.id} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{prj.client_name} <span className="font-mono-code font-normal text-[var(--on-surface-var)]">({prj.code})</span></span>
                        <span className="flex items-center gap-2">
                          <span className="font-mono-code tabular">{pct}%</span>
                          <span className={`px-2 py-0.5 text-[10px] font-bold ${alert.cls}`} style={{ borderRadius: 'var(--radius-ctl)' }}>{alert.lbl}</span>
                        </span>
                      </div>
                      <div className="h-3 w-full bg-[var(--surface-low)] border border-[var(--outline-var)] overflow-hidden" style={{ borderRadius: 'var(--radius-ctl)' }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Serapan RAB ${prj.client_name}`}>
                        <div className="h-full transition-all duration-300" style={{ width: `${pct}%`, background: alert.bar }} />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--on-surface-var)] font-mono-code tabular">
                        <span>Terpakai: {rp(used)}</span>
                        <span>Pagu: {rp(prj.rab_limit)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-5 theme-card p-5 space-y-4">
              <h2 className="font-display text-lg font-bold">Komposisi HPP (Material · Jasa · Labour)</h2>
              <div className="h-5 w-full flex overflow-hidden border border-[var(--outline-var)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                <div style={{ width: `${Math.round((hppMat / hppSum) * 100)}%`, background: 'var(--primary)' }} title={`Material: ${rp(hppMat)}`} />
                <div style={{ width: `${Math.round((hppSrv / hppSum) * 100)}%`, background: 'var(--secondary)' }} title={`Jasa: ${rp(hppSrv)}`} />
                <div style={{ width: `${Math.round((hppLab / hppSum) * 100)}%`, background: 'var(--warning)' }} title={`Labour: ${rp(hppLab)}`} />
              </div>
              <div className="space-y-2 text-xs tabular">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 inline-block" style={{ background: 'var(--primary)' }} />Material</span>
                  <span className="font-mono-code font-semibold">{rp(hppMat)} ({Math.round((hppMat / hppSum) * 100)}%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 inline-block" style={{ background: 'var(--secondary)' }} />Jasa Subkon</span>
                  <span className="font-mono-code font-semibold">{rp(hppSrv)} ({Math.round((hppSrv / hppSum) * 100)}%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 inline-block" style={{ background: 'var(--warning)' }} />Labour / Pegawai</span>
                  <span className="font-mono-code font-semibold">{rp(hppLab)} ({Math.round((hppLab / hppSum) * 100)}%)</span>
                </div>
              </div>
              {finance && (
                <div className="pt-3 border-t border-[var(--outline-var)] grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-[var(--success-bg)] text-[var(--success)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[10px] font-semibold uppercase">Kas Masuk</div>
                    <div className="font-mono-code font-bold mt-0.5">{rp(finance.total_cash_in)}</div>
                  </div>
                  <div className="p-2.5 bg-[var(--error-bg)] text-[var(--error)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="text-[10px] font-semibold uppercase">Kas Keluar</div>
                    <div className="font-mono-code font-bold mt-0.5">{rp(finance.total_cash_out)}</div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-8 theme-card overflow-hidden">
            <div className="p-4 border-b border-[var(--outline-var)] flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Purchase Orders Terbaru</h2>
              <Link href="/purchase-orders" className="text-xs font-semibold underline text-[var(--primary)]">
                Lihat Semua / Buat PO
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)] text-[11px] uppercase text-[var(--on-surface-var)]">
                  <tr>
                    <th className="p-3">No. PO</th>
                    <th className="p-3">Vendor</th>
                    <th className="p-3">Tipe</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--outline-var)]">
                  {purchaseOrders.slice(0, 6).map((po) => (
                    <tr key={po.id} className="hover:bg-[var(--surface-low)]">
                      <td className="p-3 font-mono-code font-semibold whitespace-nowrap">{po.po_number}</td>
                      <td className="p-3">{po.vendor?.name ?? '-'}</td>
                      <td className="p-3 font-mono-code">{po.po_type}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 text-[11px] font-semibold ${
                          po.status === 'ISSUED' || po.status === 'COMPLETED'
                            ? 'bg-[var(--success-bg)] text-[var(--success)]'
                            : po.status === 'REJECTED'
                              ? 'bg-[var(--error-bg)] text-[var(--error)]'
                              : 'bg-[var(--warning-bg)] text-[var(--warning)]'
                        }`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                          {po.status}
                        </span>
                      </td>
                      <td className="p-3 text-right font-mono-code whitespace-nowrap">{rp(po.grand_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="lg:col-span-4 theme-card p-4 space-y-3">
            <h2 className="font-display text-lg font-bold">Audit Trail Terbaru</h2>
            <div className="space-y-2.5 text-xs">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="pb-2.5 border-b border-[var(--outline-var)] last:border-b-0 last:pb-0">
                  <div className="font-mono-code text-[11px] font-semibold text-[var(--on-surface-var)]">{log.action}</div>
                  <div className="text-[var(--on-surface)] mt-0.5">{log.description}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
