<?php

namespace App\Services;

use App\Models\PolicySetting;
use App\Models\Vendor;

class TaxService
{
    public const MATERAI_THRESHOLD = 5_000_000;
    public const MATERAI_AMOUNT = 10_000;

    public function effectiveVatRate(string $vatCode, bool $isPkp): float
    {
        if (! $isPkp) {
            return 0.0;
        }

        return match ($vatCode) {
            'PPN11' => 11.0,
            'PPN12' => 12.0,
            default => 0.0,
        };
    }

    public function effectiveWhtRate(array $item, ?Vendor $vendor = null): float
    {
        $code = $item['wht_code'] ?? 'NONE';
        $unitPrice = (int) ($item['unit_price'] ?? 0);

        return match ($code) {
            'PPH21_TER' => $this->pph21TerDailyRate($unitPrice),
            'PPH21' => 2.5,
            'PPH23' => 2.0,
            'PPH42_KECIL' => 1.75,
            'PPH42_MENENGAH', 'PPH42_BESAR' => 2.65,
            'PPH42_NONSBU' => 4.0,
            'PPH42_AUTO' => $this->sbuFinalRate($vendor?->sbu_type ?? 'MENENGAH'),
            default => 0.0,
        };
    }

    public function pph21TerDailyRate(int $dailyWage): float
    {
        if ($dailyWage <= 450_000) {
            return 0.0;
        }
        if ($dailyWage <= 2_500_000) {
            return 0.5;
        }

        return 2.5;
    }

    public function sbuFinalRate(string $sbuType): float
    {
        return match (strtoupper($sbuType)) {
            'KECIL' => 1.75,
            'MENENGAH', 'BESAR' => 2.65,
            default => 4.0,
        };
    }

    public function calculatePo(array $items, ?Vendor $vendor = null, ?PolicySetting $policy = null): array
    {
        $isPkp = $vendor ? (bool) $vendor->is_pkp : true;
        $retentionEnabled = $policy ? (bool) $policy->retention_enabled : true;

        $subMat = 0;
        $subSrv = 0;
        $subLab = 0;
        $dppVat11 = 0;
        $vatTotal = 0;
        $whtTotal = 0;
        $computedItems = [];

        foreach ($items as $item) {
            $qty = (float) ($item['qty'] ?? 0);
            $price = (int) ($item['unit_price'] ?? 0);
            $type = strtoupper($item['item_type'] ?? 'MATERIAL');
            $vatCode = $isPkp ? ($item['vat_code'] ?? 'PPN11') : 'NONE';
            $whtCode = $item['wht_code'] ?? 'NONE';

            $base = (int) round($qty * $price);
            if ($type === 'MATERIAL') {
                $subMat += $base;
            } elseif ($type === 'SERVICE') {
                $subSrv += $base;
            } else {
                $subLab += $base;
            }

            $vRate = $this->effectiveVatRate($vatCode, $isPkp);
            if ($vRate === 11.0) {
                $dppVat11 += $base;
            }
            $lineVat = (int) round($base * ($vRate / 100));
            $wRate = $this->effectiveWhtRate(['wht_code' => $whtCode, 'unit_price' => $price], $vendor);
            $lineWht = (int) round($base * ($wRate / 100));

            $vatTotal += $lineVat;
            $whtTotal += $lineWht;

            $computedItems[] = array_merge($item, [
                'item_type' => $type,
                'vat_code' => $vatCode,
                'wht_code' => $whtCode,
                'line_subtotal' => $base,
                'line_vat' => $lineVat,
                'line_wht' => $lineWht,
            ]);
        }

        $dppTotal = $subMat + $subSrv + $subLab;
        // PMK 131/2024: DPP Nilai Lain = 11/12 of DPP for effective 11% VAT
        $dppNilaiLain = (int) round($dppVat11 * (11 / 12));
        $materai = ($dppTotal + $vatTotal) > self::MATERAI_THRESHOLD ? self::MATERAI_AMOUNT : 0;
        $retention = ($retentionEnabled && ($subSrv + $subLab) > 0) ? (int) round($dppTotal * 0.05) : 0;
        $grandTotal = $dppTotal + $vatTotal - $whtTotal + $materai - $retention;

        $typesPresent = array_unique(array_column($computedItems, 'item_type'));
        $poType = count($typesPresent) === 1 ? reset($typesPresent) : 'MIXED';

        return [
            'po_type' => $poType,
            'is_pkp' => $isPkp,
            'subtotal_material' => $subMat,
            'subtotal_service' => $subSrv,
            'subtotal_labor' => $subLab,
            'dpp_total' => $dppTotal,
            'dpp_nilai_lain' => $dppNilaiLain,
            'vat_total' => $vatTotal,
            'wht_total' => $whtTotal,
            'materai_amount' => $materai,
            'retention_amount' => $retention,
            'grand_total' => $grandTotal,
            'items' => $computedItems,
        ];
    }
}
