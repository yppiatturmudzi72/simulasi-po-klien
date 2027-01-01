import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Download } from 'lucide-react';
import AppShell from '@/Layouts/AppShell';
import { rp, rpCompact } from '@/lib/format';
import type { FinanceSnapshot } from '@/types';

interface Invoice {
  id: number;
  inv_number: string;
  inv_date: string;
  net_payable: number;
  retention_deducted: number;
  match_status: string;
  payment_status: string;
  vendor?: { name: string };
  project?: { client_name: string };
}

interface ReminderItem {
  id: number;
  channel: string;
  entity_ref: string;
  recipient: string;
  message: string;
  created_at: string;
}

export default function FinanceTax({
  snapshot, invoices, reminders = [], canEdit,
}: { snapshot: FinanceSnapshot | null; invoices: Invoice[]; reminders?: ReminderItem[]; canEdit: boolean }) {
  const [tab, setTab] = useState<'cash' | 'pnl' | 'journal' | 'tax'>('cash');

  const sendReminder = (channel: 'WHATSAPP' | 'EMAIL', ref: string, recipient: string, amount: number) => {
    router.post('/reminders', {
      channel,
      entity_type: 'VendorInvoice',
      entity_ref: ref,
      recipient,
      message: `Pengingat jatuh tempo invoice ${ref} sebesar ${rp(amount)}. Mohon konfirmasi jadwal pembayaran.`,
    }, { preserveScroll: true });
  };

  if (!snapshot) {
    return (
      <AppShell title="Keuangan & Pajak">
        <Head title="Keuangan & Pajak" />
        <div className="theme-card p-6 text-sm text-[var(--warning)] bg-[var(--warning-bg)]">
          Modul Keuangan, Jurnal Double-Entry, dan Ekspor Pajak DJP dibatasi oleh RBAC untuk peran Finance, Direktur, PM, dan Admin.
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Keuangan & Pajak (4 Tab Otomatis)">
      <Head title="Keuangan & Pajak" />
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Saldo Kas & Bank', snapshot.ending_cash, `Saldo awal ${rp(snapshot.opening_cash)}`],
            ['Laba Bersih', snapshot.pnl.net_profit, `Margin bersih ${snapshot.pnl.net_margin_pct}%`],
            ['Total PPN Masukan', snapshot.tax.total_ppn, 'PMK 131/2024 (11/12)'],
            ['Jurnal & Neraca', snapshot.balance_sheet.total_assets, snapshot.is_journal_balanced && snapshot.balance_sheet.is_balanced ? 'Seimbang (Balanced)' : 'Perlu cek'],
          ].map(([lbl, val, sub]) => {
            const f = rpCompact(Number(val));
            return (
              <div key={String(lbl)} className="theme-card p-4 space-y-1">
                <div className="text-[11px] uppercase font-semibold text-[var(--on-surface-var)]">{lbl}</div>
                <div className="kpi-num" title={f.full}><span className="kpi-rp">{f.prefix}</span><span>{f.main}</span></div>
                <div className="text-[11px] text-[var(--on-surface-var)] truncate">{sub}</div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2" role="tablist">
          {([
            ['cash', '1. Buku Kas & Aging'],
            ['pnl', '2. Laba Rugi (P&L)'],
            ['journal', '3. Jurnal & Neraca'],
            ['tax', '4. Pajak & Ekspor DJP'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 text-xs font-semibold border ${
                tab === id ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]' : 'theme-btn-outline'
              }`}
              style={{ borderRadius: 'var(--radius-ctl)' }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'cash' && (
          <div className="space-y-4">
            <section className="theme-card p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm">Aging Hutang Vendor (Jatuh Tempo Pembayaran)</strong>
                <span className="text-[11px] text-[var(--on-surface-var)]">{snapshot.aging_ap.items.length} tagihan belum lunas</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular">
                <div className="p-3 bg-[var(--error-bg)] text-[var(--error)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  <div className="text-[11px] font-semibold uppercase">Lewat Jatuh Tempo</div>
                  <div className="font-mono-code font-bold text-sm mt-0.5">{rp(snapshot.aging_ap.overdue)}</div>
                </div>
                <div className="p-3 bg-[var(--warning-bg)] text-[var(--warning)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  <div className="text-[11px] font-semibold uppercase">Jatuh Tempo 0-7 Hari</div>
                  <div className="font-mono-code font-bold text-sm mt-0.5">{rp(snapshot.aging_ap.due_0_7)}</div>
                </div>
                <div className="p-3 bg-[var(--surface-low)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  <div className="text-[11px] font-semibold uppercase text-[var(--on-surface-var)]">Jatuh Tempo 8-30 Hari</div>
                  <div className="font-mono-code font-bold text-sm mt-0.5">{rp(snapshot.aging_ap.due_8_30)}</div>
                </div>
              </div>
              {snapshot.aging_ap.items.length > 0 && (
                <div className="space-y-2">
                  {snapshot.aging_ap.items.map((item) => (
                    <div key={item.id} className="p-2.5 bg-[var(--surface-low)] flex flex-wrap items-center justify-between gap-2" style={{ borderRadius: 'var(--radius-ctl)' }}>
                      <div>
                        <strong className="font-mono-code">{item.inv_number}</strong> · {item.vendor} · Jatuh tempo <span className="font-mono-code">{item.due_date}</span> ({item.days_left < 0 ? `${Math.abs(item.days_left)} hari lewat` : `${item.days_left} hari lagi`})
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-code font-bold">{rp(item.amount)}</span>
                        <button type="button" onClick={() => sendReminder('WHATSAPP', item.inv_number, item.vendor, item.amount)} className="px-2.5 py-1 theme-btn-outline text-[11px]">Ingatkan WA</button>
                        <button type="button" onClick={() => sendReminder('EMAIL', item.inv_number, item.vendor, item.amount)} className="px-2.5 py-1 theme-btn-outline text-[11px]">Ingatkan Email</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="theme-card overflow-hidden">
              <div className="p-4 border-b border-[var(--outline-var)] flex justify-between items-center text-xs">
                <strong className="text-sm">Mutasi Buku Kas &amp; Bank</strong>
                <a href="/exports/cashbook-csv" className="inline-flex items-center gap-1.5 px-3 py-1.5 theme-btn-outline">
                  <Download className="w-3.5 h-3.5" /><span>Unduh CSV</span>
                </a>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                    <tr><th className="p-3">Tanggal</th><th className="p-3">Ref</th><th className="p-3">Keterangan</th><th className="p-3 text-right">Masuk</th><th className="p-3 text-right">Keluar</th><th className="p-3 text-right">Saldo</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline-var)] tabular">
                    <tr><td className="p-3">2026-12-01</td><td className="p-3 font-mono-code">OB-2026</td><td className="p-3">Saldo Awal Kas &amp; Bank</td><td className="p-3 text-right font-mono-code">{rp(snapshot.opening_cash)}</td><td className="p-3 text-right">-</td><td className="p-3 text-right font-mono-code font-semibold">{rp(snapshot.opening_cash)}</td></tr>
                    {snapshot.cash_rows.map((r, i) => (
                      <tr key={i}>
                        <td className="p-3 whitespace-nowrap">{r.date}</td>
                        <td className="p-3 font-mono-code whitespace-nowrap">{r.ref}</td>
                        <td className="p-3">{r.desc}</td>
                        <td className="p-3 text-right font-mono-code text-[var(--success)] whitespace-nowrap">{r.cash_in > 0 ? rp(r.cash_in) : '-'}</td>
                        <td className="p-3 text-right font-mono-code text-[var(--error)] whitespace-nowrap">{r.cash_out > 0 ? rp(r.cash_out) : '-'}</td>
                        <td className="p-3 text-right font-mono-code font-semibold whitespace-nowrap">{rp(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {reminders.length > 0 && (
              <div className="theme-card p-4 space-y-2 text-xs">
                <strong className="text-sm">Riwayat Pengingat Terkirim</strong>
                {reminders.map((rem) => (
                  <div key={rem.id} className="text-[var(--on-surface-var)] border-b border-[var(--outline-var)] pb-1.5 last:border-b-0">
                    <span className="font-mono-code font-semibold text-[var(--on-surface)]">[{rem.channel}] {rem.entity_ref}</span> ke {rem.recipient}: {rem.message}
                  </div>
                ))}
              </div>
            )}

            <div className="theme-card overflow-hidden">
              <div className="p-4 border-b border-[var(--outline-var)]"><strong className="text-sm">Invoice Vendor (3-Way Match &amp; Pelunasan)</strong></div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                    <tr><th className="p-3">No. Invoice</th><th className="p-3">Vendor</th><th className="p-3">Match</th><th className="p-3 text-right">Bayar Bersih</th><th className="p-3 text-right">Aksi</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline-var)]">
                    {invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="p-3 font-mono-code font-semibold">{inv.inv_number}</td>
                        <td className="p-3">{inv.vendor?.name ?? '-'}</td>
                        <td className="p-3">{inv.match_status}</td>
                        <td className="p-3 text-right font-mono-code">{rp(inv.net_payable)}</td>
                        <td className="p-3 text-right">
                          {inv.payment_status === 'PAID' ? (
                            <span className="px-2 py-0.5 bg-[var(--success-bg)] text-[var(--success)] font-semibold">LUNAS</span>
                          ) : canEdit ? (
                            <button type="button" onClick={() => router.post(`/invoices/${inv.id}/pay`)} className="px-3 py-1 theme-btn-primary">Bayar</button>
                          ) : (
                            <span className="text-[var(--on-surface-var)]">UNPAID</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'pnl' && (
          <div className="theme-card p-5 space-y-2.5 text-xs max-w-2xl tabular">
            <h2 className="font-display text-xl font-bold pb-2 border-b border-[var(--outline-var)]">Laporan Laba Rugi (Profit &amp; Loss)</h2>
            <div className="flex justify-between font-semibold"><span>Pendapatan Kontrak Proyek</span><span className="font-mono-code">{rp(snapshot.pnl.revenue)}</span></div>
            <div className="flex justify-between text-[var(--on-surface-var)]"><span>HPP Material</span><span className="font-mono-code">- {rp(snapshot.pnl.hpp_material)}</span></div>
            <div className="flex justify-between text-[var(--on-surface-var)]"><span>HPP Jasa Subkon</span><span className="font-mono-code">- {rp(snapshot.pnl.hpp_service)}</span></div>
            <div className="flex justify-between text-[var(--on-surface-var)]"><span>HPP Labour / Pegawai</span><span className="font-mono-code">- {rp(snapshot.pnl.hpp_labor)}</span></div>
            <div className="flex justify-between pt-2 border-t border-[var(--outline-var)] font-bold"><span>Laba Kotor ({snapshot.pnl.gross_margin_pct}%)</span><span className="font-mono-code">{rp(snapshot.pnl.gross_profit)}</span></div>
            <div className="flex justify-between text-[var(--on-surface-var)]"><span>Beban Overhead</span><span className="font-mono-code">- {rp(snapshot.pnl.overhead)}</span></div>
            <div className="flex justify-between text-[var(--on-surface-var)]"><span>Beban Kasbon Lapangan</span><span className="font-mono-code">- {rp(snapshot.pnl.kasbon)}</span></div>
            <div className="flex justify-between text-[var(--on-surface-var)]"><span>Beban Bea Materai</span><span className="font-mono-code">- {rp(snapshot.pnl.materai)}</span></div>
            <div className="flex justify-between pt-2 border-t-2 border-[var(--outline)] text-sm font-bold text-[var(--success)]"><span>Laba Bersih ({snapshot.pnl.net_margin_pct}%)</span><span className="font-mono-code">{rp(snapshot.pnl.net_profit)}</span></div>
          </div>
        )}

        {tab === 'journal' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs tabular">
              <div className="theme-card p-4 space-y-2">
                <div className="font-display font-bold text-base border-b border-[var(--outline-var)] pb-1.5">Neraca: Aset</div>
                <div className="flex justify-between"><span>Kas &amp; Bank</span><span className="font-mono-code">{rp(snapshot.balance_sheet.cash)}</span></div>
                <div className="flex justify-between"><span>Piutang Usaha Klien</span><span className="font-mono-code">{rp(snapshot.balance_sheet.receivable)}</span></div>
                <div className="flex justify-between"><span>PPN Masukan (PMK 131)</span><span className="font-mono-code">{rp(snapshot.balance_sheet.vat_input)}</span></div>
                <div className="flex justify-between pt-2 border-t border-[var(--outline)] font-bold"><span>Total Aset</span><span className="font-mono-code">{rp(snapshot.balance_sheet.total_assets)}</span></div>
              </div>
              <div className="theme-card p-4 space-y-2">
                <div className="font-display font-bold text-base border-b border-[var(--outline-var)] pb-1.5">Neraca: Kewajiban &amp; Ekuitas</div>
                <div className="flex justify-between"><span>Hutang Usaha Vendor</span><span className="font-mono-code">{rp(snapshot.balance_sheet.payable)}</span></div>
                <div className="flex justify-between"><span>Hutang PPh</span><span className="font-mono-code">{rp(snapshot.balance_sheet.tax_payable)}</span></div>
                <div className="flex justify-between"><span>Hutang Retensi 5%</span><span className="font-mono-code">{rp(snapshot.balance_sheet.retention_payable)}</span></div>
                <div className="flex justify-between"><span>Modal + Laba Ditahan</span><span className="font-mono-code">{rp(snapshot.balance_sheet.capital + snapshot.balance_sheet.retained_earnings)}</span></div>
                <div className="flex justify-between pt-2 border-t border-[var(--outline)] font-bold"><span>Total Pasiva</span><span className="font-mono-code">{rp(snapshot.balance_sheet.total_liab_eq)}</span></div>
              </div>
            </div>

            <div className="theme-card overflow-hidden">
              <div className="p-4 border-b border-[var(--outline-var)] flex flex-wrap justify-between items-center gap-2 text-xs">
                <div>
                  <strong className="text-sm">Jurnal Umum Otomatis (Double-Entry)</strong>
                  <div className="text-[11px] text-[var(--on-surface-var)] mt-0.5">
                    {snapshot.journals.length} bukti transaksi · {snapshot.is_journal_balanced ? 'Seimbang 100%' : 'Perlu cek'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href="/exports/accurate-csv" className="px-3 py-1.5 theme-btn-outline">CSV Accurate</a>
                  <a href="/exports/mekari-csv" className="px-3 py-1.5 theme-btn-outline">CSV Mekari</a>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[600px] tabular">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)] text-[11px] uppercase tracking-wide text-[var(--on-surface-var)]">
                    <tr>
                      <th className="px-3.5 py-2.5 w-24">Kode COA</th>
                      <th className="px-3.5 py-2.5">Nama Akun &amp; Posisi</th>
                      <th className="px-3.5 py-2.5 text-right w-40">Debit (Rp)</th>
                      <th className="px-3.5 py-2.5 text-right w-40">Kredit (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.journals.flatMap((j, ji) => {
                      const jDebit = j.lines.reduce((s, x) => s + (x.debit || 0), 0);
                      const jCredit = j.lines.reduce((s, x) => s + (x.credit || 0), 0);
                      const jOk = Math.round(jDebit) === Math.round(jCredit);
                      return [
                        <tr key={`h-${ji}`} className="bg-[var(--surface-low)] border-t-2 border-[var(--outline-var)]">
                          <td colSpan={4} className="px-3.5 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <span className="px-2 py-0.5 bg-[var(--surface-card)] border border-[var(--outline-var)] font-mono-code text-[11px] font-bold text-[var(--primary)] whitespace-nowrap" style={{ borderRadius: 'var(--radius-ctl)' }}>{j.ref}</span>
                                <span className="font-mono-code text-[11px] text-[var(--on-surface-var)] whitespace-nowrap">{j.date}</span>
                                <span className="font-semibold text-[var(--on-surface)] break-words">{j.desc}</span>
                              </div>
                              <span className={`px-2 py-0.5 font-mono-code text-[10px] font-bold shrink-0 ${jOk ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--error-bg)] text-[var(--error)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                                {jOk ? 'SEIMBANG' : 'SELISIH'} · {rp(jDebit)}
                              </span>
                            </div>
                          </td>
                        </tr>,
                        ...j.lines.map((l, li) => {
                          const isCr = l.credit > 0;
                          return (
                            <tr key={`l-${ji}-${li}`} className="border-t border-[var(--outline-var)]/60 hover:bg-[var(--surface-low)]/50">
                              <td className={`px-3.5 py-2 font-mono-code whitespace-nowrap ${isCr ? 'text-[var(--on-surface-var)]' : 'font-semibold'}`}>{l.code}</td>
                              <td className={`px-3.5 py-2 ${isCr ? 'pl-8 text-[var(--on-surface-var)]' : 'font-semibold'}`}>
                                {isCr && <span className="mr-1 opacity-70" aria-hidden="true">↳</span>}
                                {l.account}
                              </td>
                              <td className={`px-3.5 py-2 text-right font-mono-code whitespace-nowrap ${l.debit > 0 ? 'font-semibold' : 'text-[var(--on-surface-var)]/60'}`}>
                                {l.debit > 0 ? rp(l.debit) : '-'}
                              </td>
                              <td className={`px-3.5 py-2 text-right font-mono-code whitespace-nowrap ${l.credit > 0 ? 'font-semibold' : 'text-[var(--on-surface-var)]/60'}`}>
                                {l.credit > 0 ? rp(l.credit) : '-'}
                              </td>
                            </tr>
                          );
                        }),
                      ];
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[var(--outline)] bg-[var(--surface-low)] font-bold">
                      <td colSpan={2} className="px-3.5 py-3">TOTAL KESELURUHAN ({snapshot.journals.length} Jurnal)</td>
                      <td className="px-3.5 py-3 text-right font-mono-code text-[var(--primary)] whitespace-nowrap">{rp(snapshot.sum_debit)}</td>
                      <td className="px-3.5 py-3 text-right font-mono-code text-[var(--primary)] whitespace-nowrap">{rp(snapshot.sum_credit)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'tax' && (
          <div className="space-y-4">
            <div className="theme-card p-4 flex flex-wrap gap-2 items-center text-xs">
              <strong className="mr-2">Ekspor Siap Upload DJP:</strong>
              <a href="/exports/coretax-xml" className="px-3 py-1.5 theme-btn-primary inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /><span>XML Coretax (PMK 131)</span></a>
              <a href="/exports/efaktur-csv" className="px-3 py-1.5 theme-btn-outline inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /><span>CSV e-Faktur FM</span></a>
              <a href="/exports/ebupot-csv" className="px-3 py-1.5 theme-btn-outline inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /><span>CSV e-Bupot PPh</span></a>
            </div>

            <div className="theme-card overflow-hidden">
              <div className="p-4 border-b border-[var(--outline-var)]"><strong className="text-sm">Faktur Pajak Masukan (PPN 11% Efektif · DPP Nilai Lain 11/12)</strong></div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                    <tr><th className="p-3">NSFP</th><th className="p-3">PO</th><th className="p-3">Vendor</th><th className="p-3 text-right">DPP</th><th className="p-3 text-right">DPP 11/12</th><th className="p-3 text-right">PPN</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline-var)] tabular">
                    {snapshot.tax.ppn_rows.map((r, i) => (
                      <tr key={i}>
                        <td className="p-3 font-mono-code whitespace-nowrap">{r.nsfp}</td>
                        <td className="p-3 font-mono-code whitespace-nowrap">{r.po_number}</td>
                        <td className="p-3">{r.vendor}</td>
                        <td className="p-3 text-right font-mono-code whitespace-nowrap">{rp(r.dpp)}</td>
                        <td className="p-3 text-right font-mono-code whitespace-nowrap">{rp(r.dpp_nilai_lain)}</td>
                        <td className="p-3 text-right font-mono-code font-semibold whitespace-nowrap">{rp(r.vat)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="theme-card overflow-hidden">
              <div className="p-4 border-b border-[var(--outline-var)]"><strong className="text-sm">Rekap Potongan PPh (21 TER / 21 Borongan / 23 / Final SBU)</strong></div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                    <tr><th className="p-3">PO</th><th className="p-3">Vendor</th><th className="p-3">Jenis</th><th className="p-3 text-right">DPP</th><th className="p-3 text-right">PPh</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline-var)] tabular">
                    {snapshot.tax.wht_rows.map((r, i) => (
                      <tr key={i}>
                        <td className="p-3 font-mono-code">{r.po_number}</td>
                        <td className="p-3">{r.vendor}</td>
                        <td className="p-3 font-mono-code">{r.tax_type}</td>
                        <td className="p-3 text-right font-mono-code">{rp(r.dpp)}</td>
                        <td className="p-3 text-right font-mono-code font-semibold">{rp(r.wht)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
