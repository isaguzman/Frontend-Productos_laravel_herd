<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Sale extends Model
{
    use HasFactory;

    /**
     * Atributos asignables de forma masiva
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'product_id',
        'quantity',
        'unit_price',
        'total_amount',
    ];

    /**
     * Conversión de tipos de datos al serializar a JSON
     *
     * @var array<string, string>
     */
    protected $casts = [
        'quantity' => 'integer',
        'unit_price' => 'decimal:2',
        'total_amount' => 'decimal:2',
    ];

    /**
     * Relación N a 1
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}