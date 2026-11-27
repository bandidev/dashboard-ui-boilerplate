<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnterpriseDocument extends Model
{
    use SoftDeletes;

    public const MODULES = ['simpeg', 'perencanaan', 'keuangan', 'sekretariat'];

    public const STATUSES = ['draft', 'submitted', 'verified', 'approved', 'rejected'];

    protected $fillable = [
        'code',
        'title',
        'module',
        'fiscal_year',
        'org_unit_id',
        'amount',
        'status',
        'document_date',
        'notes',
        'attachment_name',
        'created_by',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'fiscal_year' => 'integer',
            'amount' => 'float',
            'document_date' => 'date:Y-m-d',
        ];
    }

    public function orgUnit(): BelongsTo
    {
        return $this->belongsTo(OrgUnit::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function histories(): HasMany
    {
        return $this->hasMany(EnterpriseDocumentHistory::class, 'document_id')
            ->latest('created_at')
            ->latest('id');
    }
}
