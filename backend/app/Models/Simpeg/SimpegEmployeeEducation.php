<?php

namespace App\Models\Simpeg;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SimpegEmployeeEducation extends Model
{
    protected $table = 'simpeg_employee_educations';

    protected $fillable = [
        'employee_id',
        'entry_type',
        'level',
        'institution',
        'major',
        'graduation_year',
        'certificate_number',
        'expires_at',
        'is_highest',
    ];

    protected function casts(): array
    {
        return [
            'graduation_year' => 'integer',
            'expires_at' => 'date',
            'is_highest' => 'boolean',
        ];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(SimpegEmployee::class, 'employee_id');
    }
}
