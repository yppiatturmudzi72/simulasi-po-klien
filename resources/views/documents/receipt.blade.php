<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cetak {{ $receipt->receipt_number }} · ProcureFlow PO</title>
    <style>
        body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; background: #F8FAFC; margin: 0; padding: 24px; font-size: 12px; }
        .sheet { max-width: 780px; margin: 0 auto; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 32px; }
        .row { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
        .mono { font-family: "Courier New", monospace; }
        .muted { color: #475569; }
        .badge { display: inline-block; padding: 3px 8px; border: 1px solid #0F172A; font-size: 10px; font-weight: 700; }
        hr { border: 0; border-top: 2px solid #0F172A; margin: 16px 0; }
        .box { border: 1px solid #CBD5E1; padding: 12px; margin-top: 12px; background: #F8FAFC; }
        .actions { max-width: 780px; margin: 0 auto 12px; display: flex; gap: 8px; justify-content: flex-end; }
        .btn { padding: 8px 14px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid #0F172A; background: #0F172A; color: #FFFFFF; text-decoration: none; }
        .btn.alt { background: #FFFFFF; color: #0F172A; }
        img.evidence { max-width: 100%; max-height: 360px; border: 1px solid #CBD5E1; margin-top: 8px; }
        @media print { body { background: #FFFFFF; padding: 0; } .sheet { border: 0; padding: 0; } .actions { display: none; } }
    </style>
</head>
<body>
    <div class="actions">
        <a href="{{ url()->previous() }}" class="btn alt">Kembali</a>
        <button type="button" class="btn" onclick="window.print()">Cetak / Simpan PDF</button>
    </div>

    <article class="sheet">
        <div class="row" style="border-bottom: 1px solid #CBD5E1; padding-bottom: 10px; margin-bottom: 14px;">
            <div style="display: flex; align-items: center; gap: 12px;">
                @if(!empty($company?->company_logo_path))
                    <img src="{{ asset('storage/'.$company->company_logo_path) }}" alt="Logo perusahaan" style="max-height: 40px; max-width: 110px;" />
                @endif
                <div>
                    <div style="font-weight: 700; font-size: 13px;">{{ $company?->company_name ?? 'PT ProcureFlow Konstruksi Nusantara' }}</div>
                    <div class="muted" style="font-size: 10px;">{{ $company?->company_address ?? '-' }} · NPWP: <span class="mono">{{ $company?->company_npwp ?? '-' }}</span></div>
                </div>
            </div>
        </div>
        <div class="row">
            <div>
                <span class="badge">BERITA ACARA {{ $receipt->receipt_type }}</span>
                <h1 style="margin: 8px 0 4px; font-size: 20px;">{{ $receipt->receipt_number }}</h1>
                <div class="muted">Tanggal: <strong class="mono">{{ $receipt->received_date?->format('d M Y') }}</strong> · Ref PO: <strong class="mono">{{ $po->po_number }}</strong></div>
                <div class="muted">Proyek: <strong>{{ $po->project?->client_name }}</strong> · Vendor: <strong>{{ $po->vendor?->name }}</strong></div>
            </div>
            <div style="text-align: center; border: 1px solid #CBD5E1; padding: 8px;">
                {!! $qrSvg !!}
                <div class="mono" style="font-size: 9px; margin-top: 4px;">{{ $po->verification_code }}</div>
            </div>
        </div>

        <hr />

        <div class="box">
            <strong>Ringkasan Pemeriksaan Fisik / Progres Pekerjaan:</strong>
            <div style="margin-top: 6px; font-size: 13px;">{{ $receipt->qty_summary }}</div>
            @if($receipt->notes)
                <div class="muted" style="margin-top: 6px;">Catatan tambahan: {{ $receipt->notes }}</div>
            @endif
            @if($receipt->location_note)
                <div class="muted" style="margin-top: 4px;">Lokasi pencatatan: {{ $receipt->location_note }}</div>
            @endif
            @if($receipt->captured_at)
                <div class="muted" style="margin-top: 4px;">Waktu unggah bukti: <span class="mono">{{ $receipt->captured_at->format('d M Y H:i') }} WIB</span></div>
            @endif
        </div>

        @if($receipt->attachment_path)
            <div class="box">
                <strong>Lampiran Bukti Fisik ({{ $receipt->attachment_name }}):</strong>
                @if(str_starts_with((string) $receipt->attachment_mime, 'image/'))
                    <div><img src="{{ asset('storage/'.$receipt->attachment_path) }}" alt="Bukti {{ $receipt->receipt_number }}" class="evidence" /></div>
                @else
                    <div style="margin-top: 6px;"><a href="{{ asset('storage/'.$receipt->attachment_path) }}" target="_blank" rel="noopener">Buka Lampiran PDF/Dokumen</a></div>
                @endif
            </div>
        @endif

        <div class="muted" style="margin-top: 24px; font-size: 10px; text-align: center;">
            Verifikasi keaslian dokumen: {{ $verifyUrl }}
        </div>
    </article>
</body>
</html>
