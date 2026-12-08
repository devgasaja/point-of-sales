<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Salesman extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'phone',
        'email',
        'user_id',
        'outlet_id',
        'commission_percent',
        'is_active',
        'notes',
    ];

    protected $casts = [
        'commission_percent' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function outlet(): BelongsTo
    {
        return $this->belongsTo(Outlet::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function targets(): HasMany
    {
        return $this->hasMany(SalesmanTarget::class);
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(SalesmanCommission::class);
    }

    /**
     * Salesman aktif, baik yang lintas outlet maupun yang terikat outlet tertentu.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Salesman yang boleh dipakai pada outlet tertentu (null = semua outlet).
     */
    public function scopeForOutlet(Builder $query, ?int $outletId): Builder
    {
        if ($outletId === null) {
            return $query;
        }

        return $query->where(function (Builder $query) use ($outletId) {
            $query->whereNull('outlet_id')->orWhere('outlet_id', $outletId);
        });
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);

        if ($term === '') {
            return $query;
        }

        return $query->where(function (Builder $query) use ($term) {
            $query->where('name', 'like', "%{$term}%")
                ->orWhere('code', 'like', "%{$term}%")
                ->orWhere('phone', 'like', "%{$term}%")
                ->orWhere('email', 'like', "%{$term}%");
        });
    }
}
