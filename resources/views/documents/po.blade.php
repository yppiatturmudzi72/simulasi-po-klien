<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cetak {{ $po->po_number }} · ProcureFlow PO</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; background: #F8FAFC; margin: 0; padding: 24px; font-size: 12px; }
        .sheet { max-width: 820px; margin: 0 auto; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 32px; }
        .row { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
        .muted { color: #475569; }
        .mono { font-family: "Courier New", monospace; font-variant-numeric: tabular-nums; }
        h1 { margin: 0; font-size: 20px; letter-spacing: 0.02em; }
        .badge { display: inline-block; padding: 3px 8px; border: 1px solid #0F172A; font-size: 10px; font-weight: 700; text-transform: uppercase; }
        hr { border: 0; border-top: 2px solid #0F172A; margin: 18px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { border: 1px solid #CBD5E1; padding: 8px; text-align: left; vertical-align: top; }
        th { background: #F1F5F9; font-size: 11px; text-transform: uppercase; }
        .num { text-align: right; white-space: nowrap; font-family: "Courier New", monospace; }
        .summary { width: 320px; margin-left: auto; margin-top: 16px; }
        .summary td { border: 0; border-bottom: 1px solid #E2E8F0; padding: 5px 4px; }
        .summary tr.total td { border-top: 2px solid #0F172A; border-bottom: 0; font-weight: 700; font-size: 13px; padding-top: 8px; }
        .signs { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-top: 32px; text-align: center; }
        .sign-box { border: 1px solid #CBD5E1; padding: 12px; min-height: 92px; display: flex; flex-direction: column; justify-content: space-between; }
        .actions { max-width: 820px; margin: 0 auto 12px; display: flex; gap: 8px; justify-content: flex-end; }
        .btn { padding: 8px 14px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid #0F172A; background: #0F172A; color: #FFFFFF; text-decoration: none; }
        .btn.alt { background: #FFFFFF; color: #0F172A; }
        @media print {
            body { background: #FFFFFF; padding: 0; }
            .sheet { border: 0; padding: 0; max-width: 100%; }
            .actions { display: none; }
        }
    </style>
</head>
<body>
    <div class="actions">
        <a href="{{ url()->previous() }}" class="btn alt">Kembali</a>
        <button type="button" class="btn" onclick="window.print()">Cetak / Simpan PDF</button>
    </div>

    <article class="sheet">
        <div class="row" style="border-bottom: 1px solid #CBD5E1; padding-bottom: 12px; margin-bottom: 16px;">
            <div style="display: flex; align-items: center; gap: 12px;">
                @if(!empty($company?->company_logo_path))
                    <img src="{{ asset('storage/'.$company->company_logo_path) }}" alt="Logo perusahaan" style="max-height: 44px; max-width: 120px;" />
                @endif
                <div>
                    <div style="font-weight: 700; font-size: 14px;">{{ $company?->company_name ?? 'PT ProcureFlow Konstruksi Nusantara' }}</div>
                    <div class="muted" style="font-size: 11px;">{{ $company?->company_address ?? '-' }} · Telp: {{ $company?->company_phone ?? '-' }} · NPWP: <span class="mono">{{ $company?->company_npwp ?? '-' }}</span></div>
                </div>
            </div>
        </div>
        <div class="row">
            <div>
                <span class="badge">{{ $po->doc_kind === 'PR' ? 'PURCHASE REQUISITION' : 'PURCHASE ORDER RESMI' }} · v{{ $po->version ?? 1 }}</span>
                <h1 style="margin-top: 8px;">{{ $po->po_number }}</h1>
                <div class="muted" style="margin-top: 4px;">
                    Tanggal Terbit: <strong class="mono">{{ $po->issue_date?->format('d M Y') }}</strong>
                    · Jatuh Tempo: <strong class="mono">{{ $po->due_date?->format('d M Y') ?? '-' }}</strong>
                </div>
                <div class="muted" style="margin-top: 2px;">Status Dokumen: <strong>{{ $po->status }}</strong> · Tipe: <strong>{{ $po->po_type }}</strong></div>
            </div>
            <div style="text-align: center; border: 1px solid #CBD5E1; padding: 8px;">
                {!! $qrSvg !!}
                <div class="mono" style="font-size: 9px; margin-top: 4px;">{{ $po->verification_code }}</div>
                <div style="font-size: 9px;"><a href="{{ $verifyUrl }}" target="_blank" rel="noopener">Cek Keaslian</a></div>
            </div>
        </div>

        <hr />

        <div class="row">
            <div style="flex: 1;">
                <div class="muted" style="font-size: 10px; text-transform: uppercase; font-weight: 700;">Kepada Vendor</div>
                <div style="font-weight: 700; font-size: 13px; margin-top: 2px;">{{ $po->vendor?->name }}</div>
                <div class="muted">NPWP: <span class="mono">{{ $po->vendor?->npwp ?? '-' }}</span></div>
                <div class="muted">Status Pajak: <strong>{{ $po->vendor?->is_pkp ? 'PKP (PPN 11%)' : 'Non-PKP (PPN 0%)' }}</strong> · SBU: <strong>{{ $po->vendor?->sbu_type }}</strong></div>
                <div class="muted">{{ $po->vendor?->address }}</div>
            </div>
            <div style="flex: 1;">
                <div class="muted" style="font-size: 10px; text-transform: uppercase; font-weight: 700;">Untuk Proyek</div>
                <div style="font-weight: 700; font-size: 13px; margin-top: 2px;">{{ $po->project?->client_name }}</div>
                <div>{{ $po->project?->project_name }}</div>
                <div class="muted">Kode Proyek: <span class="mono">{{ $po->project?->code }}</span></div>
                <div class="muted">Ref PO Klien: <span class="mono">{{ $po->project?->client_po_number ?? '-' }}</span></div>
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th style="width: 36px;">No</th>
                    <th>Kategori</th>
                    <th>Deskripsi Pekerjaan / Barang</th>
                    <th class="num">Qty</th>
                    <th>Satuan</th>
                    <th class="num">Harga Satuan</th>
                    <th class="num">Subtotal</th>
                </tr>
            </thead>
            <tbody>
                @foreach($po->items as $idx => $it)
                    <tr>
                        <td class="num">{{ $idx + 1 }}</td>
                        <td class="mono">{{ $it->item_type }}</td>
                        <td>{{ $it->description }}</td>
                        <td class="num">{{ number_format($it->qty, 2, ',', '.') }}</td>
                        <td>{{ $it->uom }}</td>
                        <td class="num">Rp {{ number_format($it->unit_price, 0, ',', '.') }}</td>
                        <td class="num">Rp {{ number_format($it->line_subtotal, 0, ',', '.') }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>

        <table class="summary">
            <tr><td>Subtotal / DPP</td><td class="num">Rp {{ number_format($po->dpp_total, 0, ',', '.') }}</td></tr>
            <tr><td class="muted">DPP Nilai Lain (PMK 131 · 11/12)</td><td class="num muted">Rp {{ number_format($po->dpp_nilai_lain, 0, ',', '.') }}</td></tr>
            <tr><td>PPN</td><td class="num">Rp {{ number_format($po->vat_total, 0, ',', '.') }}</td></tr>
            <tr><td>Potongan PPh</td><td class="num">- Rp {{ number_format($po->wht_total, 0, ',', '.') }}</td></tr>
            <tr><td>Bea Materai</td><td class="num">Rp {{ number_format($po->materai_amount, 0, ',', '.') }}</td></tr>
            <tr><td>Retensi 5% (BAST 2)</td><td class="num">- Rp {{ number_format($po->retention_amount, 0, ',', '.') }}</td></tr>
            <tr class="total"><td>Total Bayar Bersih</td><td class="num">Rp {{ number_format($po->grand_total, 0, ',', '.') }}</td></tr>
        </table>

        @if($po->notes)
            <div style="margin-top: 16px; padding: 10px; background: #F8FAFC; border: 1px solid #E2E8F0;">
                <strong>Catatan:</strong> {{ $po->notes }}
            </div>
        @endif

        <div class="signs">
            <div class="sign-box">
                <div class="muted">Dibuat Oleh</div>
                <div style="border-top: 1px solid #94A3B8; padding-top: 4px; font-weight: 700;">Project Manager</div>
            </div>
            <div class="sign-box">
                <div class="muted">Disetujui Oleh</div>
                <div style="border-top: 1px solid #94A3B8; padding-top: 4px; font-weight: 700;">Direktur Utama</div>
            </div>
            <div class="sign-box">
                <div class="muted">Konfirmasi Vendor</div>
                <div style="border-top: 1px solid #94A3B8; padding-top: 4px; font-weight: 700;">{{ $po->vendor?->name }}</div>
            </div>
        </div>

        <div class="muted" style="margin-top: 20px; font-size: 10px; text-align: center;">
            Dokumen resmi dihasilkan oleh ProcureFlow PO v2.0. Verifikasi keaslian via tautan: {{ $verifyUrl }}
        </div>
    </article>
</body>
</html>
