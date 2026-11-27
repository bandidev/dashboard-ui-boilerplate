<?php

namespace App\Models\Simpeg;

use Illuminate\Database\Eloquent\Model;

class SimpegRank extends Model
{
    protected $table = 'simpeg_ranks';

    protected $fillable = [
        'category',
        'code',
        'name',
        'sort_order',
        'base_salary_min',
        'base_salary_max',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'base_salary_min' => 'decimal:2',
            'base_salary_max' => 'decimal:2',
        ];
    }
}
