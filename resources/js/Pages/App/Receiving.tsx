import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Camera, FileText, Printer, ScanLine, Upload } from 'lucide-react';
import AppShell from '@/Layouts/AppShell';
import { fmtDate, rp } from '@/lib/format';
import type { Project, PurchaseOrder, SharedProps } from '@/types';

interface KasbonRow {
  id: number;
  num: string;
  tx_date: string;
  category: string;
  merchant: string;
  description: string;
  amount: number;
  receipt_path?: string | null;
  receipt_name?: string | null;
  project?: { client_name: string };
}

export default function Receiving({
  purchaseOrders, projects = [], cashAdvances = [],
}: { purchaseOrders: PurchaseOrder[]; projects?: Project[]; cashAdvances?: KasbonRow[] }) {
  const { auth } = usePage<SharedProps>().props;
  const canReceive = auth.user?.permissions.receive_goods ?? false;
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [locations, setLocations] = useState<Record<number, string>>({});
  const [files, setFiles] = useState<Record<number, File | null>>({});

  // Smart OCR Kasbon Scanner State
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrMsg, setOcrMsg] = useState('');
  const [kasbon, setKasbon] = useState({
    project_id: projects[0]?.id ?? 1,
    tx_date: '2026-12-31',
    category: 'KASBON',
    merchant: '',
    description: '',
    amount: 0,
  });

  const runOcr = async () => {
    if (!ocrFile) return;
    setOcrBusy(true);
    setOcrMsg('');
    try {
      const fd = new FormData();
      fd.append('receipt', ocrFile);
      const token = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement | null)?.content || '';
      const xsrf = document.cookie.split('; ').find((r) => r.startsWith('XSRF-TOKEN='))?.split('=')[1];
      const res = await fetch('/receipts/scan-ocr', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          ...(token ? { 'X-CSRF-TOKEN': token } : {}),
          ...(xsrf ? { 'X-XSRF-TOKEN': decodeURIComponent(xsrf) } : {}),
        },
        body: fd,
      });
      if (!res.ok) throw new Error('Gagal membaca struk.');
      const data = await res.json();
      setKasbon((prev) => ({
        ...prev,
        merchant: data.merchant || prev.merchant,
        category: data.category || prev.category,
        amount: data.amount || prev.amount,
        tx_date: data.tx_date || prev.tx_date,
        description: data.description || prev.description,
      }));
      setOcrMsg('Berhasil diekstrak otomatis. Periksa angka sebelum menyimpan.');
    } catch {
      setOcrMsg('Ekstraksi gagal, silakan isi data secara manual.');
    } finally {
      setOcrBusy(false);
    }
  };

  const submitKasbon = () => {
    const fd = new FormData();
    fd.append('project_id', String(kasbon.project_id));
    fd.append('tx_date', kasbon.tx_date);
    fd.append('category', kasbon.category);
    fd.append('merchant', kasbon.merchant);
    fd.append('description', kasbon.description);
    fd.append('amount', String(kasbon.amount));
    if (ocrFile) fd.append('receipt', ocrFile);
    router.post('/cash-advances', fd, {
      forceFormData: true,
      onSuccess: () => {
        setOcrFile(null);
        setOcrMsg('');
        setKasbon((p) => ({ ...p, merchant: '', description: '', amount: 0 }));
      },
    });
  };

  const submitReceipt = (poId: number, rt: 'GRN' | 'BAST1' | 'BAST2') => {
    const fd = new FormData();
    fd.append('receipt_type', rt);
    fd.append('qty_summary', notes[poId]?.trim() || `Pencatatan ${rt} fisik sesuai PO`);
    if (locations[poId]?.trim()) fd.append('location_note', locations[poId].trim());
    if (files[poId]) fd.append('attachment', files[poId] as File);
    router.post(`/purchase-orders/${poId}/receipts`, fd, {
      forceFormData: true,
      onSuccess: () => {
        setNotes((prev) => ({ ...prev, [poId]: '' }));
        setLocations((prev) => ({ ...prev, [poId]: '' }));
        setFiles((prev) => ({ ...prev, [poId]: null }));
      },
    });
  };

  return (
    <AppShell title="Penerimaan (GRN, BAST & Scan Struk OCR)">
      <Head title="GRN & BAST" />
      <div className="space-y-5">
        {/* OCR Receipt / Kasbon Scanner */}
        {canReceive && (
          <section className="theme-card p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--outline-var)]">
              <strong className="text-sm font-display flex items-center gap-2">
                <ScanLine className="w-4 h-4" />
                <span>Foto Struk Kasbon &amp; Isi Otomatis (OCR)</span>
              </strong>
              {ocrMsg && <span className="text-[11px] font-semibold text-[var(--success)]">{ocrMsg}</span>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <label className="md:col-span-5 inline-flex items-center gap-2 px-3 py-2 theme-btn-outline truncate">
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{ocrFile?.name || 'Pilih Foto Struk / Nota (JPG, PNG, PDF, TXT)'}</span>
                <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.txt" className="sr-only" onChange={(e) => setOcrFile(e.target.files?.[0] ?? null)} />
              </label>
              <button type="button" disabled={!ocrFile || ocrBusy} onClick={runOcr} className="md:col-span-3 px-3 py-2 theme-btn-primary">
                {ocrBusy ? 'Membaca...' : 'Ekstrak Otomatis (OCR)'}
              </button>
              <select className="md:col-span-4 theme-input py-1.5" value={kasbon.project_id} onChange={(e) => setKasbon({ ...kasbon, project_id: Number(e.target.value) })}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.client_name} ({p.code})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input type="text" placeholder="Nama Toko / Merchant" className="theme-input" value={kasbon.merchant} onChange={(e) => setKasbon({ ...kasbon, merchant: e.target.value })} />
              <select className="theme-input" value={kasbon.category} onChange={(e) => setKasbon({ ...kasbon, category: e.target.value })}>
                <option value="KASBON">Kasbon</option>
                <option value="BBM">BBM</option>
                <option value="KONSUMSI">Konsumsi</option>
                <option value="ATK">ATK</option>
              </select>
              <input type="number" placeholder="Nominal (Rp)" className="theme-input tabular" value={kasbon.amount || ''} onChange={(e) => setKasbon({ ...kasbon, amount: Number(e.target.value) })} />
              <input type="text" placeholder="Keterangan" className="theme-input" value={kasbon.description} onChange={(e) => setKasbon({ ...kasbon, description: e.target.value })} />
              <button type="button" disabled={!kasbon.merchant || kasbon.amount <= 0} onClick={submitKasbon} className="px-3 py-2 theme-btn-primary">
                Simpan Kasbon
              </button>
            </div>
            {cashAdvances.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {cashAdvances.slice(0, 4).map((k) => (
                  <span key={k.id} className="px-2.5 py-1 bg-[var(--surface-low)] border border-[var(--outline-var)] font-mono-code text-[11px]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    {k.num} · {k.merchant} ({rp(k.amount)})
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {purchaseOrders.map((po) => (
          <article key={po.id} className="theme-card p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--outline-var)]">
              <div>
                <div className="font-mono-code font-bold text-sm">{po.po_number} · {po.vendor?.name}</div>
                <div className="text-[var(--on-surface-var)]">{po.project?.client_name} · Tipe {po.po_type}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 font-semibold ${po.bast1_approved ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--surface-low)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                  BAST 1: {po.bast1_approved ? 'Selesai' : 'Belum'}
                </span>
                <span className={`px-2 py-0.5 font-semibold ${po.bast2_approved ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--surface-low)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                  BAST 2: {po.bast2_approved ? 'Selesai' : 'Belum'}
                </span>
                <a href={`/purchase-orders/${po.id}/print`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 px-2.5 py-1 theme-btn-outline">
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak PO</span>
                </a>
              </div>
            </div>

            {canReceive && (
              <div className="p-3.5 bg-[var(--surface-low)] space-y-2.5" style={{ borderRadius: 'var(--radius-ctl)' }}>
                <div className="font-semibold flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Unggah Bukti Barang / Hasil Kerja (JPG, PNG, WEBP, PDF maks. 5MB)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                  <input type="text" placeholder="Ringkasan pemeriksaan / progres QC..." className="md:col-span-5 theme-input py-1.5 text-xs" value={notes[po.id] ?? ''} onChange={(e) => setNotes({ ...notes, [po.id]: e.target.value })} />
                  <input type="text" placeholder="Lokasi (mis. Gudang Blok B)" className="md:col-span-3 theme-input py-1.5 text-xs" value={locations[po.id] ?? ''} onChange={(e) => setLocations({ ...locations, [po.id]: e.target.value })} />
                  <label className="md:col-span-4 inline-flex items-center gap-2 px-3 py-1.5 theme-btn-outline text-xs truncate">
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{files[po.id]?.name || 'Pilih Foto / PDF Bukti'}</span>
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="sr-only" onChange={(e) => setFiles({ ...files, [po.id]: e.target.files?.[0] ?? null })} />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['GRN', 'BAST1', 'BAST2'] as const).map((rt) => (
                    <button key={rt} type="button" onClick={() => submitReceipt(po.id, rt)} className="px-3 py-1.5 theme-btn-primary text-xs">
                      Simpan {rt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 bg-[var(--surface-low)] space-y-2" style={{ borderRadius: 'var(--radius-ctl)' }}>
                <div className="font-semibold">Riwayat GRN &amp; BAST</div>
                {(po.receipts ?? []).map((r) => (
                  <div key={r.id} className="p-2.5 bg-[var(--surface-card)] border border-[var(--outline-var)] space-y-1.5" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code font-semibold">{r.receipt_number} · {fmtDate(r.received_date)}</span>
                      <a href={`/receipts/${r.id}/print`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-[11px] font-semibold underline text-[var(--primary)]">
                        <Printer className="w-3 h-3" /><span>Cetak PDF</span>
                      </a>
                    </div>
                    <div className="text-[var(--on-surface-var)]">{r.qty_summary}</div>
                    {r.location_note && <div className="text-[11px] text-[var(--on-surface-var)]">Lokasi: {r.location_note}</div>}
                    {r.attachment_path && (
                      r.attachment_mime?.startsWith('image/') ? (
                        <a href={`/storage/${r.attachment_path}`} target="_blank" rel="noopener" className="block">
                          <img src={`/storage/${r.attachment_path}`} alt={r.attachment_name || 'Bukti fisik'} className="max-h-32 border border-[var(--outline-var)] object-cover" />
                        </a>
                      ) : (
                        <a href={`/storage/${r.attachment_path}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-[11px] underline text-[var(--primary)]">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{r.attachment_name || 'Buka Lampiran'}</span>
                        </a>
                      )
                    )}
                  </div>
                ))}
                {(!po.receipts || po.receipts.length === 0) && <div className="text-[var(--on-surface-var)]">Belum ada catatan.</div>}
              </div>

              <div className="p-3 bg-[var(--surface-low)] space-y-1.5" style={{ borderRadius: 'var(--radius-ctl)' }}>
                <div className="font-semibold">Log Kerja Harian</div>
                {(po.daily_logs ?? []).map((dl) => (
                  <div key={dl.id} className="p-2.5 bg-[var(--surface-card)] border border-[var(--outline-var)] text-[var(--on-surface-var)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    {fmtDate(dl.log_date)} · <strong className="text-[var(--on-surface)]">{dl.worker_name}</strong> ({dl.worker_count} org, {dl.hours_worked} jam): {dl.output_note}
                  </div>
                ))}
                {(!po.daily_logs || po.daily_logs.length === 0) && <div className="text-[var(--on-surface-var)]">Belum ada log kerja.</div>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
