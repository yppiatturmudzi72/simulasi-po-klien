<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorInvoice extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'inv_date' => 'date',
            'due_date' => 'date',
            'paid_at' => 'datetime',
            'amount' => 'integer',
            'retention_deducted' => 'integer',
            'net_payable' => 'integer',
        ];
    }

    public function purchaseOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }
}
