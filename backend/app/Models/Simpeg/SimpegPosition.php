<?php

namespace App\Models\Simpeg;

use Illuminate\Database\Eloquent\Model;

class SimpegPosition extends Model
{
    protected $table = 'simpeg_positions';

    protected $fillable = [
        'code',
        'name',
        'position_type',
        'echelon',
        'job_class',
        'bup_age',
        'default_tpp',
    ];

    protected function casts(): array
    {
        return [
            'job_class' => 'integer',
            'bup_age' => 'integer',
            'default_tpp' => 'decimal:2',
        ];
    }
}
