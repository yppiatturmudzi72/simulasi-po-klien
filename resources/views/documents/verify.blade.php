<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verifikasi Dokumen {{ $code }} · ProcureFlow PO</title>
    <style>
        body { font-family: Arial, Helvetica, sans-serif; background: #F8FAFC; color: #0F172A; padding: 32px 16px; }
        .card { max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 28px; }
        .ok { display: inline-block; padding: 4px 10px; background: #DCFCE7; color: #14532D; font-weight: 700; font-size: 11px; }
        .bad { display: inline-block; padding: 4px 10px; background: #FEE2E2; color: #991B1B; font-weight: 700; font-size: 11px; }
        .mono { font-family: "Courier New", monospace; }
        dl { display: grid; grid-template-columns: 160px 1fr; gap: 8px; margin-top: 16px; font-size: 13px; }
        dt { color: #475569; }
        dd { margin: 0; font-weight: 600; }
    </style>
</head>
<body>
    <main class="card">
        @if($po)
            <span class="ok">DOKUMEN RESMI TERVERIFIKASI</span>
            <h1 style="margin: 12px 0 4px; font-size: 22px;" class="mono">{{ $po->po_number }}</h1>
            <p style="margin: 0; color: #475569; font-size: 12px;">Kode verifikasi: <span class="mono">{{ $code }}</span></p>
            <dl>
                <dt>Status PO</dt><dd>{{ $po->status }}</dd>
                <dt>Proyek</dt><dd>{{ $po->project?->client_name }} · {{ $po->project?->project_name }}</dd>
                <dt>Vendor</dt><dd>{{ $po->vendor?->name }}</dd>
                <dt>Tanggal Terbit</dt><dd class="mono">{{ $po->issue_date?->format('d M Y') }}</dd>
                <dt>Total Nilai (DPP)</dt><dd class="mono">Rp {{ number_format($po->dpp_total, 0, ',', '.') }}</dd>
                <dt>Grand Total</dt><dd class="mono">Rp {{ number_format($po->grand_total, 0, ',', '.') }}</dd>
                <dt>BAST 1 / BAST 2</dt><dd>{{ $po->bast1_approved ? 'Selesai' : 'Belum' }} / {{ $po->bast2_approved ? 'Selesai' : 'Belum' }}</dd>
            </dl>
        @else
            <span class="bad">DOKUMEN TIDAK DITEMUKAN</span>
            <h1 style="margin: 12px 0 4px; font-size: 20px;">Kode <span class="mono">{{ $code }}</span> tidak terdaftar</h1>
            <p style="color: #475569; font-size: 13px;">Pastikan QR Code atau kode verifikasi berasal dari dokumen resmi ProcureFlow PO.</p>
        @endif
    </main>
</body>
</html>
