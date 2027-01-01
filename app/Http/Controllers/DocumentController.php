<?php

namespace App\Http\Controllers;

use App\Models\GoodsReceipt;
use App\Models\PolicySetting;
use App\Models\PurchaseOrder;
use Illuminate\Http\Response;
use Illuminate\View\View;

class DocumentController extends Controller
{
    public function printPo(PurchaseOrder $purchaseOrder): View
    {
        if (! $purchaseOrder->verification_code) {
            $purchaseOrder->update([
                'verification_code' => strtoupper(substr(hash('sha256', $purchaseOrder->po_number.'|PROCUREFLOW'), 0, 12)),
            ]);
        }

        $purchaseOrder->load(['project', 'vendor', 'items', 'receipts']);
        $verifyUrl = route('documents.verify', ['code' => $purchaseOrder->verification_code]);

        return view('documents.po', [
            'po' => $purchaseOrder,
            'company' => PolicySetting::current(),
            'verifyUrl' => $verifyUrl,
            'qrSvg' => $this->buildDeterministicQrSvg($verifyUrl),
        ]);
    }

    public function printReceipt(GoodsReceipt $receipt): View
    {
        $receipt->load(['purchaseOrder.project', 'purchaseOrder.vendor']);
        $po = $receipt->purchaseOrder;
        if (! $po->verification_code) {
            $po->update([
                'verification_code' => strtoupper(substr(hash('sha256', $po->po_number.'|PROCUREFLOW'), 0, 12)),
            ]);
        }
        $verifyUrl = route('documents.verify', ['code' => $po->verification_code]);

        return view('documents.receipt', [
            'receipt' => $receipt,
            'po' => $po,
            'company' => PolicySetting::current(),
            'verifyUrl' => $verifyUrl,
            'qrSvg' => $this->buildDeterministicQrSvg($verifyUrl),
        ]);
    }

    public function verify(string $code): View|Response
    {
        $po = PurchaseOrder::with(['project', 'vendor', 'receipts'])
            ->where('verification_code', strtoupper($code))
            ->first();

        if (! $po) {
            return response()->view('documents.verify', [
                'po' => null,
                'code' => strtoupper($code),
            ], 404);
        }

        return view('documents.verify', [
            'po' => $po,
            'code' => $po->verification_code,
        ]);
    }

    private function buildDeterministicQrSvg(string $payload): string
    {
        $size = 21;
        $hash = hash('sha256', $payload, true);
        $bits = '';
        for ($i = 0; $i < strlen($hash); $i++) {
            $bits .= str_pad(decbin(ord($hash[$i])), 8, '0', STR_PAD_LEFT);
        }
        while (strlen($bits) < $size * $size) {
            $bits .= $bits;
        }

        $isFinder = function (int $r, int $c) use ($size): bool {
            return ($r < 7 && $c < 7) || ($r < 7 && $c >= $size - 7) || ($r >= $size - 7 && $c < 7);
        };

        $finderDark = function (int $lr, int $lc): bool {
            if ($lr === 0 || $lr === 6 || $lc === 0 || $lc === 6) {
                return true;
            }
            return $lr >= 2 && $lr <= 4 && $lc >= 2 && $lc <= 4;
        };

        $rects = '';
        $cell = 5;
        $dim = $size * $cell;
        for ($r = 0; $r < $size; $r++) {
            for ($c = 0; $c < $size; $c++) {
                $dark = false;
                if ($r < 7 && $c < 7) {
                    $dark = $finderDark($r, $c);
                } elseif ($r < 7 && $c >= $size - 7) {
                    $dark = $finderDark($r, $c - ($size - 7));
                } elseif ($r >= $size - 7 && $c < 7) {
                    $dark = $finderDark($r - ($size - 7), $c);
                } elseif (! $isFinder($r, $c)) {
                    $dark = $bits[($r * $size + $c) % strlen($bits)] === '1';
                }
                if ($dark) {
                    $x = $c * $cell;
                    $y = $r * $cell;
                    $rects .= "<rect x=\"{$x}\" y=\"{$y}\" width=\"{$cell}\" height=\"{$cell}\" fill=\"#0F172A\"/>";
                }
            }
        }

        return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {$dim} {$dim}\" width=\"96\" height=\"96\" role=\"img\" aria-label=\"QR verifikasi dokumen\">{$rects}</svg>";
    }
}
