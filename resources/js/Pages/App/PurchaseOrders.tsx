import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ArrowRightLeft, Copy, GitBranch, Plus, Trash2, Wifi, WifiOff } from 'lucide-react';
import AppShell from '@/Layouts/AppShell';
import { calcDraftTax, fmtDate, rp } from '@/lib/format';
import type { Project, PurchaseOrder, SharedProps, Vendor } from '@/types';

const COMMON_UOMS = ['pcs', 'batang', 'zak', 'm', 'm2', 'm3', 'kg', 'liter', 'roll', 'box', 'set', 'lot', 'unit', 'titik', 'HOK', 'hari', 'bulan', 'inch'];
const DRAFT_KEY = 'procureflow_po_offline_draft_v1';

interface Props {
  purchaseOrders: PurchaseOrder[];
  projects: Project[];
  vendors: Vendor[];
}

export default function PurchaseOrders({ purchaseOrders, projects, vendors }: Props) {
  const { auth, policy } = usePage<SharedProps>().props;
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [savedNotice, setSavedNotice] = useState('');
  const [reviseTarget, setReviseTarget] = useState<PurchaseOrder | null>(null);
  const [revReason, setRevReason] = useState('');
  const [revMultiplier, setRevMultiplier] = useState(1.1);

  const form = useForm({
    doc_kind: 'PO' as 'PR' | 'PO',
    project_id: projects[0]?.id ?? 1,
    vendor_id: vendors[0]?.id ?? 1,
    issue_date: '2026-12-30',
    notes: '',
    items: [
      { item_type: 'MATERIAL' as 'MATERIAL' | 'SERVICE' | 'LABOR', description: '', qty: 1, uom: 'pcs', unit_price: 0, vat_code: 'PPN11', wht_code: 'NONE' },
    ],
  });

  useEffect(() => {
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  // Offline Draft Auto-Save to localStorage
  useEffect(() => {
    const hasContent = form.data.items.some((i) => i.description.trim() !== '' || i.unit_price > 0) || form.data.notes.trim() !== '';
    if (!hasContent) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form.data));
      setSavedNotice('Draft tersimpan lokal (aman saat sinyal lemah)');
    } catch {}
  }, [form.data]);

  const restoreDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        form.setData(JSON.parse(raw));
        setSavedNotice('Draft lokal berhasil dipulihkan.');
      }
    } catch {}
  };

  const selectedVendor = vendors.find((v) => v.id === Number(form.data.vendor_id));
  const isPkp = selectedVendor ? selectedVendor.is_pkp : true;
  const preview = calcDraftTax(form.data.items, isPkp, policy?.retention_enabled ?? true);

  const addRow = () => {
    form.setData('items', [
      ...form.data.items,
      { item_type: 'MATERIAL', description: '', qty: 1, uom: 'pcs', unit_price: 0, vat_code: isPkp ? 'PPN11' : 'NONE', wht_code: 'NONE' },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<typeof form.data.items[0]>) => {
    form.setData('items', form.data.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeRow = (idx: number) => {
    if (form.data.items.length === 1) return;
    form.setData('items', form.data.items.filter((_, i) => i !== idx));
  };

  const submitRevision = () => {
    if (!reviseTarget || !revReason.trim()) return;
    router.post(`/purchase-orders/${reviseTarget.id}/revise`, {
      revision_reason: revReason.trim(),
      multiplier: revMultiplier,
    }, {
      onSuccess: () => {
        setReviseTarget(null);
        setRevReason('');
      },
    });
  };

  return (
    <AppShell title="Purchase Orders & PR">
      <Head title="Purchase Orders" />
      <div className="space-y-6">
        <datalist id="uom-list">
          {COMMON_UOMS.map((u) => <option key={u} value={u} />)}
        </datalist>

        {/* PWA Connectivity & Offline Draft Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-semibold ${online ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--warning-bg)] text-[var(--warning)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
            {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{online ? 'Online' : 'Offline Mode (Draft Lokal Aktif)'}</span>
          </span>
          <div className="flex items-center gap-2">
            {savedNotice && <span className="text-[11px] text-[var(--on-surface-var)]">{savedNotice}</span>}
            <button type="button" onClick={restoreDraft} className="px-2.5 py-1 theme-btn-outline text-[11px]">Pulihkan Draft</button>
          </div>
        </div>

        {auth.user?.permissions.create_po && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              form.post('/purchase-orders', {
                onSuccess: () => {
                  try { localStorage.removeItem(DRAFT_KEY); } catch {}
                  setSavedNotice('');
                  form.reset('notes', 'items');
                },
              });
            }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            <section className="lg:col-span-8 theme-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--outline-var)]">
                <h2 className="font-display text-xl font-bold">Buat PR / PO Baru</h2>
                <div className="flex gap-1.5">
                  {(['PR', 'PO'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => form.setData('doc_kind', k)}
                      className={`px-3 py-1 text-xs font-semibold border ${
                        form.data.doc_kind === k
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                          : 'theme-btn-outline'
                      }`}
                      style={{ borderRadius: 'var(--radius-ctl)' }}
                    >
                      {k === 'PR' ? 'PR (Pengajuan)' : 'PO (Resmi)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold">Proyek</span>
                  <select className="w-full theme-input" value={form.data.project_id} onChange={(e) => form.setData('project_id', Number(e.target.value))}>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.client_name} ({p.code})</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Vendor</span>
                  <select
                    className="w-full theme-input"
                    value={form.data.vendor_id}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      const v = vendors.find((x) => x.id === nextId);
                      form.setData({
                        ...form.data,
                        vendor_id: nextId,
                        items: form.data.items.map((it) => ({ ...it, vat_code: v && !v.is_pkp ? 'NONE' : it.vat_code })),
                      });
                    }}
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>{v.name} ({v.is_pkp ? 'PKP' : 'Non-PKP'})</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold">Tanggal</span>
                  <input type="date" className="w-full theme-input" value={form.data.issue_date} onChange={(e) => form.setData('issue_date', e.target.value)} required />
                </label>
              </div>

              {!isPkp && (
                <div className="px-3 py-2 text-xs bg-[var(--warning-bg)] text-[var(--warning)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  Vendor <strong>{selectedVendor?.name}</strong> berstatus Non-PKP: PPN seluruh baris otomatis dikunci 0% sesuai aturan DJP.
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                  <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                    <tr>
                      <th className="p-2">Kategori</th>
                      <th className="p-2">Deskripsi Item / Jasa / Labour</th>
                      <th className="p-2 w-20">Qty</th>
                      <th className="p-2 w-24">Satuan</th>
                      <th className="p-2 w-32">Harga (Rp)</th>
                      <th className="p-2 w-24">PPN</th>
                      <th className="p-2 w-28">PPh</th>
                      <th className="p-2 w-10"><span className="sr-only">Hapus</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline-var)]">
                    {form.data.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="p-2">
                          <select className="w-full theme-input py-1 px-1.5 text-xs" value={it.item_type} onChange={(e) => updateRow(idx, { item_type: e.target.value as any })}>
                            <option value="MATERIAL">Material</option>
                            <option value="SERVICE">Jasa</option>
                            <option value="LABOR">Labour</option>
                          </select>
                        </td>
                        <td className="p-2">
                          <input type="text" placeholder="Contoh: Semen Portland 50kg" className="w-full theme-input py-1 px-2 text-xs" value={it.description} onChange={(e) => updateRow(idx, { description: e.target.value })} required />
                        </td>
                        <td className="p-2">
                          <input type="number" min="0.1" step="any" className="w-full theme-input py-1 px-2 text-xs tabular" value={it.qty} onChange={(e) => updateRow(idx, { qty: Number(e.target.value) })} required />
                        </td>
                        <td className="p-2">
                          <input list="uom-list" className="w-full theme-input py-1 px-2 text-xs" value={it.uom} onChange={(e) => updateRow(idx, { uom: e.target.value })} required />
                        </td>
                        <td className="p-2">
                          <input type="number" min="0" className="w-full theme-input py-1 px-2 text-xs tabular" value={it.unit_price} onChange={(e) => updateRow(idx, { unit_price: Number(e.target.value) })} required />
                        </td>
                        <td className="p-2">
                          <select disabled={!isPkp} className="w-full theme-input py-1 px-1.5 text-xs" value={isPkp ? it.vat_code : 'NONE'} onChange={(e) => updateRow(idx, { vat_code: e.target.value })}>
                            <option value="PPN11">PPN 11%</option>
                            <option value="PPN12">PPN 12%</option>
                            <option value="NONE">0%</option>
                          </select>
                        </td>
                        <td className="p-2">
                          <select className="w-full theme-input py-1 px-1.5 text-xs" value={it.wht_code} onChange={(e) => updateRow(idx, { wht_code: e.target.value })}>
                            <option value="NONE">Tanpa PPh</option>
                            <option value="PPH21_TER">PPh 21 TER</option>
                            <option value="PPH21">PPh 21 (2,5%)</option>
                            <option value="PPH23">PPh 23 (2%)</option>
                            <option value="PPH42_KECIL">Final 1,75%</option>
                            <option value="PPH42_MENENGAH">Final 2,65%</option>
                            <option value="PPH42_NONSBU">Final 4%</option>
                          </select>
                        </td>
                        <td className="p-2 text-center">
                          <button type="button" onClick={() => removeRow(idx)} className="p-1.5 text-[var(--error)] hover:bg-[var(--error-bg)]" aria-label="Hapus baris">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={addRow} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs theme-btn-outline">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris Item</span>
                </button>
                <input type="text" placeholder="Catatan pengiriman (opsional)" className="flex-1 min-w-[200px] theme-input py-1.5 text-xs" value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
              </div>
            </section>

            <aside className="lg:col-span-4 theme-card p-5 space-y-3 text-xs sticky top-20">
              <h3 className="font-display text-lg font-bold border-b border-[var(--outline-var)] pb-2">Ringkasan Pajak Otomatis</h3>
              <div className="space-y-2 tabular">
                <div className="flex justify-between"><span>Material</span><span className="font-mono-code">{rp(preview.subMat)}</span></div>
                <div className="flex justify-between"><span>Jasa Subkon</span><span className="font-mono-code">{rp(preview.subSrv)}</span></div>
                <div className="flex justify-between"><span>Labour / Pegawai</span><span className="font-mono-code">{rp(preview.subLab)}</span></div>
                <div className="flex justify-between pt-2 border-t border-[var(--outline-var)] font-semibold"><span>Subtotal / DPP</span><span className="font-mono-code">{rp(preview.dpp)}</span></div>
                <div className="flex justify-between text-[var(--on-surface-var)]"><span>DPP Nilai Lain (11/12)</span><span className="font-mono-code">{rp(preview.dppNilaiLain)}</span></div>
                <div className="flex justify-between"><span>PPN ({isPkp ? 'PMK 131' : 'Non-PKP'})</span><span className="font-mono-code">{rp(preview.vat)}</span></div>
                <div className="flex justify-between text-[var(--error)]"><span>Potongan PPh</span><span className="font-mono-code">- {rp(preview.wht)}</span></div>
                <div className="flex justify-between"><span>Bea Materai (&gt;5jt)</span><span className="font-mono-code">{rp(preview.materai)}</span></div>
                <div className="flex justify-between"><span>Retensi 5% (BAST 2)</span><span className="font-mono-code">- {rp(preview.retention)}</span></div>
                <div className="flex justify-between pt-2 border-t border-[var(--outline)] text-sm font-bold"><span>Total Bayar Bersih</span><span className="font-mono-code">{rp(preview.grandTotal)}</span></div>
              </div>
              <button type="submit" disabled={form.processing} className="w-full py-2.5 px-4 text-xs theme-btn-primary">
                {form.processing ? 'Menyimpan...' : `Simpan & Ajukan ${form.data.doc_kind}`}
              </button>
            </aside>
          </form>
        )}

        {/* Inline Revision / Addendum Diff Panel */}
        {reviseTarget && (
          <section className="theme-card p-5 border-2 border-[var(--primary)] space-y-3 text-xs">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <strong className="text-sm font-display">Revisi / Addendum: {reviseTarget.po_number} (v{reviseTarget.version ?? 1} ke v{(reviseTarget.version ?? 1) + 1})</strong>
              <button type="button" onClick={() => setReviseTarget(null)} className="px-2.5 py-1 theme-btn-outline">Batal</button>
            </div>
            <p className="text-[var(--on-surface-var)]">Versi lama tidak akan dihapus. Sistem membuat versi baru untuk jejak audit perbandingan.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" placeholder="Alasan revisi (mis. tambahan volume pekerjaan)" className="sm:col-span-2 theme-input" value={revReason} onChange={(e) => setRevReason(e.target.value)} />
              <label className="flex items-center gap-2">
                <span>Faktor Qty:</span>
                <input type="number" step="0.05" min="0.1" max="5" className="w-24 theme-input tabular" value={revMultiplier} onChange={(e) => setRevMultiplier(Number(e.target.value))} />
              </label>
            </div>
            {reviseTarget.grand_total !== null && (
              <div className="p-3 bg-[var(--surface-low)] flex flex-wrap gap-6 font-mono-code tabular" style={{ borderRadius: 'var(--radius-ctl)' }}>
                <span>Lama: <strong>{rp(reviseTarget.grand_total)}</strong></span>
                <span>Estimasi Baru: <strong>{rp(Math.round(reviseTarget.grand_total * revMultiplier))}</strong></span>
                <span className="text-[var(--primary)]">Selisih: <strong>{rp(Math.round(reviseTarget.grand_total * (revMultiplier - 1)))}</strong></span>
              </div>
            )}
            <button type="button" onClick={submitRevision} className="px-4 py-2 theme-btn-primary">Terbitkan Revisi v{(reviseTarget.version ?? 1) + 1}</button>
          </section>
        )}

        {/* Existing PO Table with 1-Click Actions */}
        <section className="theme-card overflow-hidden">
          <div className="p-4 border-b border-[var(--outline-var)]">
            <h2 className="font-display text-xl font-bold">Daftar Dokumen PR &amp; PO ({purchaseOrders.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)] uppercase text-[11px] text-[var(--on-surface-var)]">
                <tr>
                  <th className="p-3">Nomor</th>
                  <th className="p-3">Tanggal</th>
                  <th className="p-3">Proyek</th>
                  <th className="p-3">Vendor</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Grand Total</th>
                  <th className="p-3 text-right">Aksi 1-Klik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline-var)]">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-[var(--surface-low)]">
                    <td className="p-3 font-mono-code font-semibold whitespace-nowrap">
                      {po.po_number} <span className="text-[10px] text-[var(--on-surface-var)]">v{po.version ?? 1}</span>
                    </td>
                    <td className="p-3 whitespace-nowrap">{fmtDate(po.issue_date)}</td>
                    <td className="p-3">{po.project?.client_name ?? '-'}</td>
                    <td className="p-3">{po.vendor?.name ?? '-'}</td>
                    <td className="p-3">{po.status}</td>
                    <td className="p-3 text-right font-mono-code font-semibold whitespace-nowrap">{rp(po.grand_total)}</td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {po.doc_kind === 'PR' && (
                          <button type="button" onClick={() => router.post(`/purchase-orders/${po.id}/convert-to-po`)} className="inline-flex items-center gap-1 px-2 py-1 theme-btn-primary text-[11px]">
                            <ArrowRightLeft className="w-3 h-3" /><span>Jadi PO</span>
                          </button>
                        )}
                        <button type="button" onClick={() => router.post(`/purchase-orders/${po.id}/duplicate`)} className="inline-flex items-center gap-1 px-2 py-1 theme-btn-outline text-[11px]" title="Duplikat 1 klik">
                          <Copy className="w-3 h-3" /><span>Duplikat</span>
                        </button>
                        <button type="button" onClick={() => setReviseTarget(po)} className="inline-flex items-center gap-1 px-2 py-1 theme-btn-outline text-[11px]" title="Buat revisi versi baru">
                          <GitBranch className="w-3 h-3" /><span>Revisi</span>
                        </button>
                        <a href={`/purchase-orders/${po.id}/print`} target="_blank" rel="noopener" className="px-2 py-1 theme-btn-outline text-[11px] font-semibold">
                          PDF
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
