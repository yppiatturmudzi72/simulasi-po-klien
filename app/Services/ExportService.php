<?php

namespace App\Services;

class ExportService
{
    public function coretaxXml(array $snapshot): string
    {
        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<TaxInvoiceBulk>\n";
        $xml .= "  <Regulation>PMK-131-2024</Regulation>\n";
        $xml .= "  <ListOfTaxInvoice>\n";
        foreach ($snapshot['tax']['ppn_rows'] as $row) {
            $xml .= "    <TaxInvoice>\n";
            $xml .= '      <TaxInvoiceDate>'.htmlspecialchars($row['date'])."</TaxInvoiceDate>\n";
            $xml .= '      <TaxInvoiceNumber>'.htmlspecialchars($row['nsfp'])."</TaxInvoiceNumber>\n";
            $xml .= '      <Reference>'.htmlspecialchars($row['po_number'])."</Reference>\n";
            $xml .= '      <VendorName>'.htmlspecialchars($row['vendor'])."</VendorName>\n";
            $xml .= '      <VendorNPWP>'.htmlspecialchars($row['npwp'])."</VendorNPWP>\n";
            $xml .= '      <TaxBase>'.(int) $row['dpp']."</TaxBase>\n";
            $xml .= '      <OtherTaxBase>'.(int) $row['dpp_nilai_lain']."</OtherTaxBase>\n";
            $xml .= "      <VATRate>12</VATRate>\n";
            $xml .= '      <VAT>'.(int) $row['vat']."</VAT>\n";
            $xml .= "    </TaxInvoice>\n";
        }
        $xml .= "  </ListOfTaxInvoice>\n";
        $xml .= "</TaxInvoiceBulk>\n";

        return $xml;
    }

    public function efakturCsv(array $snapshot): string
    {
        $lines = ['FM,KD_JENIS_TRANSAKSI,FG_PENGGANTI,NOMOR_FAKTUR,MASA_PAJAK,TAHUN_PAJAK,TANGGAL_FAKTUR,NPWP,NAMA,DPP,DPP_NILAI_LAIN_11_12,PPN,REFERENSI'];
        foreach ($snapshot['tax']['ppn_rows'] as $row) {
            $lines[] = implode(',', [
                'FM', '01', '0',
                $this->csv($row['nsfp']),
                '12', '2026',
                $this->csv($row['date']),
                $this->csv($row['npwp']),
                $this->csv($row['vendor']),
                $row['dpp'],
                $row['dpp_nilai_lain'],
                $row['vat'],
                $this->csv($row['po_number']),
            ]);
        }

        return implode("\n", $lines)."\n";
    }

    public function ebupotCsv(array $snapshot): string
    {
        $lines = ['TANGGAL,NO_PO,VENDOR,NPWP,JENIS_PPH,DPP,PPH_DIPOTONG'];
        foreach ($snapshot['tax']['wht_rows'] as $row) {
            $lines[] = implode(',', [
                $this->csv($row['date']),
                $this->csv($row['po_number']),
                $this->csv($row['vendor']),
                $this->csv($row['npwp']),
                $this->csv($row['tax_type']),
                $row['dpp'],
                $row['wht'],
            ]);
        }

        return implode("\n", $lines)."\n";
    }

    public function cashbookCsv(array $snapshot): string
    {
        $lines = ['TANGGAL,REFERENSI,PROYEK,KETERANGAN,KAS_MASUK,KAS_KELUAR,SALDO'];
        $lines[] = implode(',', ['2026-12-01', 'OPENING', 'Perusahaan', '"Saldo Awal Kas & Bank"', $snapshot['opening_cash'], 0, $snapshot['opening_cash']]);
        foreach ($snapshot['cash_rows'] as $row) {
            $lines[] = implode(',', [
                $this->csv($row['date']),
                $this->csv($row['ref']),
                $this->csv($row['project']),
                $this->csv($row['desc']),
                $row['cash_in'],
                $row['cash_out'],
                $row['balance'],
            ]);
        }

        return implode("\n", $lines)."\n";
    }

    public function accountingJournalCsv(array $snapshot, string $target = 'accurate'): string
    {
        $header = $target === 'mekari'
            ? 'TransactionDate,TransactionNumber,AccountCode,AccountName,Debit,Credit,Memo'
            : 'TANGGAL,NO_BUKTI,KODE_AKUN,NAMA_AKUN,DEBIT,KREDIT,KETERANGAN';
        $lines = [$header];
        foreach ($snapshot['journals'] as $j) {
            foreach ($j['lines'] as $l) {
                $lines[] = implode(',', [
                    $this->csv($j['date']),
                    $this->csv($j['ref']),
                    $this->csv($l['code']),
                    $this->csv($l['account']),
                    $l['debit'],
                    $l['credit'],
                    $this->csv($j['desc']),
                ]);
            }
        }

        return implode("\n", $lines)."\n";
    }

    private function csv(string $value): string
    {
        return '"'.str_replace('"', '""', $value).'"';
    }
}
