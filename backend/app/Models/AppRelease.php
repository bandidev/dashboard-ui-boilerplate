<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppRelease extends Model
{
    protected $table = 'app_releases';

    protected $fillable = [
        'version',
        'title',
        'release_type',
        'released_at',
        'summary',
        'highlights',
        'is_current',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'released_at' => 'date',
            'highlights' => 'array',
            'is_current' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
