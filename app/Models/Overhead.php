<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Overhead extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['tx_date' => 'date', 'amount' => 'integer', 'is_paid' => 'boolean'];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
