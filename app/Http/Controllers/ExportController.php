<?php

namespace App\Http\Controllers;

use App\Services\AccountingService;
use App\Services\ExportService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ExportController extends Controller
{
    public function download(Request $request, string $type, AccountingService $accounting, ExportService $export): Response
    {
        abort_unless($request->user()?->canViewFinancials(), 403, 'Akses ekspor keuangan dibatasi oleh RBAC.');

        $projectId = $request->query('project') ? (int) $request->query('project') : null;
        $snap = $accounting->snapshot($projectId);

        return match ($type) {
            'coretax-xml' => response($export->coretaxXml($snap), 200, [
                'Content-Type' => 'application/xml; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="coretax-pmk131-2026.xml"',
            ]),
            'efaktur-csv' => response($export->efakturCsv($snap), 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="efaktur-fm-2026.csv"',
            ]),
            'ebupot-csv' => response($export->ebupotCsv($snap), 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="ebupot-pph-2026.csv"',
            ]),
            'cashbook-csv' => response($export->cashbookCsv($snap), 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="buku-kas-2026.csv"',
            ]),
            'accurate-csv' => response($export->accountingJournalCsv($snap, 'accurate'), 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="jurnal-accurate-2026.csv"',
            ]),
            'mekari-csv' => response($export->accountingJournalCsv($snap, 'mekari'), 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="jurnal-mekari-2026.csv"',
            ]),
            default => abort(404),
        };
    }
}
