<?php

namespace App\Services;

use App\Models\CashAdvance;
use App\Models\ClientPayment;
use App\Models\Overhead;
use App\Models\PolicySetting;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\VendorInvoice;

class AccountingService
{
    public function snapshot(?int $projectId = null): array
    {
        $policy = PolicySetting::current();
        $openingCash = (int) $policy->opening_cash;

        $projects = Project::when($projectId, fn ($q) => $q->where('id', $projectId))->orderBy('id')->get();
        $pos = PurchaseOrder::with(['vendor', 'project', 'items'])
            ->where('doc_kind', 'PO')
            ->whereIn('status', ['ISSUED', 'PARTIAL', 'COMPLETED'])
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->orderBy('issue_date')
            ->get();

        $invoices = VendorInvoice::with(['vendor', 'project', 'purchaseOrder'])
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->orderBy('inv_date')
            ->get();

        $payments = ClientPayment::with('project')
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->orderBy('tx_date')
            ->get();

        $overheads = Overhead::with('project')
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->orderBy('tx_date')
            ->get();

        $kasbons = CashAdvance::with('project')
            ->when($projectId, fn ($q) => $q->where('project_id', $projectId))
            ->orderBy('tx_date')
            ->get();

        // 1. Cashbook
        $cashRows = [];
        $runBal = $openingCash;
        $totIn = 0;
        $totOut = 0;

        foreach ($payments as $p) {
            $amt = (int) $p->amount;
            $totIn += $amt;
            $runBal += $amt;
            $cashRows[] = [
                'date' => $p->tx_date?->format('Y-m-d') ?? '',
                'ref' => $p->receipt_number,
                'project' => $p->project?->client_name ?? '-',
                'desc' => 'Termin Klien: '.$p->termin_label,
                'cash_in' => $amt,
                'cash_out' => 0,
                'balance' => $runBal,
            ];
        }

        foreach ($invoices->where('payment_status', 'PAID') as $inv) {
            $amt = (int) $inv->net_payable;
            $totOut += $amt;
            $runBal -= $amt;
            $cashRows[] = [
                'date' => $inv->inv_date?->format('Y-m-d') ?? '',
                'ref' => $inv->inv_number,
                'project' => $inv->project?->client_name ?? '-',
                'desc' => 'Bayar Vendor: '.($inv->vendor?->name ?? '-'),
                'cash_in' => 0,
                'cash_out' => $amt,
                'balance' => $runBal,
            ];
        }

        foreach ($overheads->where('is_paid', true) as $o) {
            $amt = (int) $o->amount;
            $totOut += $amt;
            $runBal -= $amt;
            $cashRows[] = [
                'date' => $o->tx_date?->format('Y-m-d') ?? '',
                'ref' => $o->code,
                'project' => $o->project?->client_name ?? '-',
                'desc' => 'Overhead: '.$o->description,
                'cash_in' => 0,
                'cash_out' => $amt,
                'balance' => $runBal,
            ];
        }

        foreach ($kasbons as $k) {
            $amt = (int) $k->amount;
            $totOut += $amt;
            $runBal -= $amt;
            $cashRows[] = [
                'date' => $k->tx_date?->format('Y-m-d') ?? '',
                'ref' => $k->num,
                'project' => $k->project?->client_name ?? '-',
                'desc' => 'Kasbon: '.$k->merchant.' ('.$k->description.')',
                'cash_in' => 0,
                'cash_out' => $amt,
                'balance' => $runBal,
            ];
        }

        // 2. Double-Entry Journals & Chart of Accounts
        $coa = [
            '1100' => ['name' => 'Kas & Bank', 'type' => 'ASSET', 'debit' => $openingCash, 'credit' => 0],
            '1200' => ['name' => 'Piutang Usaha Klien', 'type' => 'ASSET', 'debit' => 0, 'credit' => 0],
            '1300' => ['name' => 'PPN Masukan (PMK 131)', 'type' => 'ASSET', 'debit' => 0, 'credit' => 0],
            '2100' => ['name' => 'Hutang Usaha Vendor', 'type' => 'LIAB', 'debit' => 0, 'credit' => 0],
            '2200' => ['name' => 'Hutang PPh (21/23/Final)', 'type' => 'LIAB', 'debit' => 0, 'credit' => 0],
            '2300' => ['name' => 'Hutang Retensi 5%', 'type' => 'LIAB', 'debit' => 0, 'credit' => 0],
            '3100' => ['name' => 'Modal Disetor Awal', 'type' => 'EQUITY', 'debit' => 0, 'credit' => $openingCash],
            '4100' => ['name' => 'Pendapatan Kontrak Proyek', 'type' => 'REV', 'debit' => 0, 'credit' => 0],
            '5100' => ['name' => 'HPP Material', 'type' => 'EXP', 'debit' => 0, 'credit' => 0],
            '5200' => ['name' => 'HPP Jasa Subkon', 'type' => 'EXP', 'debit' => 0, 'credit' => 0],
            '5300' => ['name' => 'HPP Tenaga Kerja / Labour', 'type' => 'EXP', 'debit' => 0, 'credit' => 0],
            '6100' => ['name' => 'Beban Overhead Proyek', 'type' => 'EXP', 'debit' => 0, 'credit' => 0],
            '6200' => ['name' => 'Beban Kasbon Lapangan', 'type' => 'EXP', 'debit' => 0, 'credit' => 0],
            '6300' => ['name' => 'Beban Bea Materai', 'type' => 'EXP', 'debit' => 0, 'credit' => 0],
        ];

        $journals = [];
        $pushJournal = function (string $date, string $ref, string $project, string $desc, array $lines) use (&$coa, &$journals): void {
            foreach ($lines as $l) {
                $coa[$l['code']]['debit'] += (int) $l['debit'];
                $coa[$l['code']]['credit'] += (int) $l['credit'];
            }
            $journals[] = [
                'date' => $date,
                'ref' => $ref,
                'project' => $project,
                'desc' => $desc,
                'lines' => $lines,
            ];
        };

        $pushJournal('2026-12-01', 'OB-2026', 'Perusahaan', 'Saldo Awal Kas & Modal Disetor', [
            ['code' => '1100', 'account' => 'Kas & Bank', 'debit' => $openingCash, 'credit' => 0],
            ['code' => '3100', 'account' => 'Modal Disetor Awal', 'debit' => 0, 'credit' => $openingCash],
        ]);

        // Subtract opening balance from double-count in coa accumulator (rebuilt strictly via journals)
        $coa['1100']['debit'] -= $openingCash;
        $coa['3100']['credit'] -= $openingCash;

        foreach ($projects as $prj) {
            $cv = (int) $prj->contract_value;
            if ($cv > 0) {
                $pushJournal($prj->start_date?->format('Y-m-d') ?? '2026-12-05', $prj->client_po_number ?? $prj->code, $prj->client_name, 'Pengakuan Kontrak: '.$prj->project_name, [
                    ['code' => '1200', 'account' => 'Piutang Usaha Klien', 'debit' => $cv, 'credit' => 0],
                    ['code' => '4100', 'account' => 'Pendapatan Kontrak Proyek', 'debit' => 0, 'credit' => $cv],
                ]);
            }
        }

        foreach ($payments as $pay) {
            $amt = (int) $pay->amount;
            $pushJournal($pay->tx_date?->format('Y-m-d') ?? '2026-12-12', $pay->receipt_number, $pay->project?->client_name ?? '-', 'Penerimaan Termin: '.$pay->termin_label, [
                ['code' => '1100', 'account' => 'Kas & Bank', 'debit' => $amt, 'credit' => 0],
                ['code' => '1200', 'account' => 'Piutang Usaha Klien', 'debit' => 0, 'credit' => $amt],
            ]);
        }

        $taxPpnRows = [];
        $taxWhtRows = [];
        $totPpn = 0;
        $totPph21 = 0;
        $totPph23 = 0;
        $totPphFinal = 0;

        foreach ($pos as $po) {
            $lines = [];
            if ($po->subtotal_material > 0) {
                $lines[] = ['code' => '5100', 'account' => 'HPP Material', 'debit' => (int) $po->subtotal_material, 'credit' => 0];
            }
            if ($po->subtotal_service > 0) {
                $lines[] = ['code' => '5200', 'account' => 'HPP Jasa Subkon', 'debit' => (int) $po->subtotal_service, 'credit' => 0];
            }
            if ($po->subtotal_labor > 0) {
                $lines[] = ['code' => '5300', 'account' => 'HPP Tenaga Kerja / Labour', 'debit' => (int) $po->subtotal_labor, 'credit' => 0];
            }
            if ($po->vat_total > 0) {
                $lines[] = ['code' => '1300', 'account' => 'PPN Masukan (PMK 131)', 'debit' => (int) $po->vat_total, 'credit' => 0];
                $totPpn += (int) $po->vat_total;
                $taxPpnRows[] = [
                    'date' => $po->issue_date?->format('Y-m-d') ?? '',
                    'po_number' => $po->po_number,
                    'vendor' => $po->vendor?->name ?? '-',
                    'npwp' => $po->vendor?->npwp ?? '-',
                    'is_pkp' => (bool) ($po->vendor?->is_pkp),
                    'dpp' => (int) $po->dpp_total,
                    'dpp_nilai_lain' => (int) $po->dpp_nilai_lain,
                    'vat' => (int) $po->vat_total,
                    'nsfp' => $policy->nsfp_prefix.str_pad((string) $po->id, 8, '0', STR_PAD_LEFT),
                ];
            }
            if ($po->materai_amount > 0) {
                $lines[] = ['code' => '6300', 'account' => 'Beban Bea Materai', 'debit' => (int) $po->materai_amount, 'credit' => 0];
            }
            if ($po->wht_total > 0) {
                $lines[] = ['code' => '2200', 'account' => 'Hutang PPh (21/23/Final)', 'debit' => 0, 'credit' => (int) $po->wht_total];
                foreach ($po->items as $it) {
                    if ($it->line_wht > 0) {
                        $code = $it->wht_code;
                        if (str_starts_with($code, 'PPH21')) {
                            $totPph21 += (int) $it->line_wht;
                        } elseif ($code === 'PPH23') {
                            $totPph23 += (int) $it->line_wht;
                        } else {
                            $totPphFinal += (int) $it->line_wht;
                        }
                        $taxWhtRows[] = [
                            'date' => $po->issue_date?->format('Y-m-d') ?? '',
                            'po_number' => $po->po_number,
                            'vendor' => $po->vendor?->name ?? '-',
                            'npwp' => $po->vendor?->npwp ?? '-',
                            'tax_type' => $code,
                            'dpp' => (int) $it->line_subtotal,
                            'wht' => (int) $it->line_wht,
                        ];
                    }
                }
            }
            if ($po->retention_amount > 0) {
                $lines[] = ['code' => '2300', 'account' => 'Hutang Retensi 5%', 'debit' => 0, 'credit' => (int) $po->retention_amount];
            }
            $apCredit = (int) $po->grand_total;
            if ($apCredit > 0) {
                $lines[] = ['code' => '2100', 'account' => 'Hutang Usaha Vendor', 'debit' => 0, 'credit' => $apCredit];
            }

            if ($lines) {
                $pushJournal($po->issue_date?->format('Y-m-d') ?? '2026-12-15', $po->po_number, $po->project?->client_name ?? '-', 'Pengakuan PO '.$po->po_type.' ('.($po->vendor?->name ?? '-').')', $lines);
            }
        }

        foreach ($invoices->where('payment_status', 'PAID') as $inv) {
            $amt = (int) $inv->net_payable;
            $pushJournal($inv->inv_date?->format('Y-m-d') ?? '2026-12-20', $inv->inv_number, $inv->project?->client_name ?? '-', 'Pelunasan Invoice '.($inv->vendor?->name ?? '-'), [
                ['code' => '2100', 'account' => 'Hutang Usaha Vendor', 'debit' => $amt, 'credit' => 0],
                ['code' => '1100', 'account' => 'Kas & Bank', 'debit' => 0, 'credit' => $amt],
            ]);
        }

        foreach ($overheads as $o) {
            $amt = (int) $o->amount;
            $creditCode = $o->is_paid ? '1100' : '2100';
            $creditName = $o->is_paid ? 'Kas & Bank' : 'Hutang Usaha Vendor';
            $pushJournal($o->tx_date?->format('Y-m-d') ?? '2026-12-18', $o->code, $o->project?->client_name ?? '-', 'Overhead: '.$o->description, [
                ['code' => '6100', 'account' => 'Beban Overhead Proyek', 'debit' => $amt, 'credit' => 0],
                ['code' => $creditCode, 'account' => $creditName, 'debit' => 0, 'credit' => $amt],
            ]);
        }

        foreach ($kasbons as $k) {
            $amt = (int) $k->amount;
            $pushJournal($k->tx_date?->format('Y-m-d') ?? '2026-12-19', $k->num, $k->project?->client_name ?? '-', 'Kasbon: '.$k->merchant, [
                ['code' => '6200', 'account' => 'Beban Kasbon Lapangan', 'debit' => $amt, 'credit' => 0],
                ['code' => '1100', 'account' => 'Kas & Bank', 'debit' => 0, 'credit' => $amt],
            ]);
        }

        $sumDebit = 0;
        $sumCredit = 0;
        foreach ($journals as $j) {
            foreach ($j['lines'] as $l) {
                $sumDebit += (int) $l['debit'];
                $sumCredit += (int) $l['credit'];
            }
        }

        $revTotal = (int) ($coa['4100']['credit'] - $coa['4100']['debit']);
        $hppMat = (int) ($coa['5100']['debit'] - $coa['5100']['credit']);
        $hppSrv = (int) ($coa['5200']['debit'] - $coa['5200']['credit']);
        $hppLab = (int) ($coa['5300']['debit'] - $coa['5300']['credit']);
        $totHpp = $hppMat + $hppSrv + $hppLab;
        $ovhTotal = (int) ($coa['6100']['debit'] - $coa['6100']['credit']);
        $kasTotal = (int) ($coa['6200']['debit'] - $coa['6200']['credit']);
        $matExp = (int) ($coa['6300']['debit'] - $coa['6300']['credit']);
        $grossProfit = $revTotal - $totHpp;
        $netProfit = $grossProfit - $ovhTotal - $kasTotal - $matExp;

        $totalAssets = ($coa['1100']['debit'] - $coa['1100']['credit'])
            + ($coa['1200']['debit'] - $coa['1200']['credit'])
            + ($coa['1300']['debit'] - $coa['1300']['credit']);

        $totalLiab = ($coa['2100']['credit'] - $coa['2100']['debit'])
            + ($coa['2200']['credit'] - $coa['2200']['debit'])
            + ($coa['2300']['credit'] - $coa['2300']['debit']);

        $equity = ($coa['3100']['credit'] - $coa['3100']['debit']) + $netProfit;
        $totalLiabEq = $totalLiab + $equity;

        // 3. Aging Hutang Vendor (AP) based on due_date (or inv_date + 14 days fallback)
        $today = now()->startOfDay();
        $agingBuckets = ['due_0_7' => 0, 'due_8_30' => 0, 'overdue' => 0, 'items' => []];
        foreach ($invoices->where('payment_status', 'UNPAID') as $inv) {
            $due = $inv->due_date ?? $inv->inv_date?->copy()->addDays(14) ?? $today;
            $daysLeft = (int) $today->diffInDays($due->copy()->startOfDay(), false);
            $amt = (int) $inv->net_payable;
            $bucket = $daysLeft < 0 ? 'OVERDUE' : ($daysLeft <= 7 ? 'DUE_0_7' : 'DUE_8_30');
            if ($bucket === 'OVERDUE') {
                $agingBuckets['overdue'] += $amt;
            } elseif ($bucket === 'DUE_0_7') {
                $agingBuckets['due_0_7'] += $amt;
            } else {
                $agingBuckets['due_8_30'] += $amt;
            }
            $agingBuckets['items'][] = [
                'id' => $inv->id,
                'inv_number' => $inv->inv_number,
                'vendor' => $inv->vendor?->name ?? '-',
                'phone' => $inv->vendor?->phone ?? '',
                'due_date' => $due->format('Y-m-d'),
                'days_left' => $daysLeft,
                'bucket' => $bucket,
                'amount' => $amt,
            ];
        }

        return [
            'opening_cash' => $openingCash,
            'cash_rows' => $cashRows,
            'total_cash_in' => $totIn,
            'total_cash_out' => $totOut,
            'ending_cash' => $runBal,
            'aging_ap' => $agingBuckets,
            'pnl' => [
                'revenue' => $revTotal,
                'hpp_material' => $hppMat,
                'hpp_service' => $hppSrv,
                'hpp_labor' => $hppLab,
                'total_hpp' => $totHpp,
                'gross_profit' => $grossProfit,
                'overhead' => $ovhTotal,
                'kasbon' => $kasTotal,
                'materai' => $matExp,
                'net_profit' => $netProfit,
                'gross_margin_pct' => $revTotal > 0 ? round(($grossProfit / $revTotal) * 100, 1) : 0.0,
                'net_margin_pct' => $revTotal > 0 ? round(($netProfit / $revTotal) * 100, 1) : 0.0,
            ],
            'journals' => $journals,
            'sum_debit' => $sumDebit,
            'sum_credit' => $sumCredit,
            'is_journal_balanced' => $sumDebit === $sumCredit,
            'balance_sheet' => [
                'cash' => $coa['1100']['debit'] - $coa['1100']['credit'],
                'receivable' => $coa['1200']['debit'] - $coa['1200']['credit'],
                'vat_input' => $coa['1300']['debit'] - $coa['1300']['credit'],
                'total_assets' => $totalAssets,
                'payable' => $coa['2100']['credit'] - $coa['2100']['debit'],
                'tax_payable' => $coa['2200']['credit'] - $coa['2200']['debit'],
                'retention_payable' => $coa['2300']['credit'] - $coa['2300']['debit'],
                'capital' => $coa['3100']['credit'] - $coa['3100']['debit'],
                'retained_earnings' => $netProfit,
                'total_liab_eq' => $totalLiabEq,
                'is_balanced' => $totalAssets === $totalLiabEq,
            ],
            'tax' => [
                'total_ppn' => $totPpn,
                'total_pph21' => $totPph21,
                'total_pph23' => $totPph23,
                'total_pph_final' => $totPphFinal,
                'ppn_rows' => $taxPpnRows,
                'wht_rows' => $taxWhtRows,
            ],
        ];
    }
}
