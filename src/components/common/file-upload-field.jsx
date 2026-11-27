import { useRef, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/**
 * Reusable drag-and-drop FileUploadField with extension/size validation.
 * Ideal for SK Kepegawaian, dokumen RKA, bukti SPJ/kuitansi, dan lampiran notulen.
 */
export function FileUploadField({
  value = [],
  onChange,
  accept = '.pdf,.jpg,.jpeg,.png,.xlsx,.docx',
  maxSizeMb = 5,
  multiple = false,
  disabled = false,
  helperText,
  className,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');

  const files = Array.isArray(value) ? value : value ? [value] : [];
  const allowedExts = accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const validateAndAdd = (incomingList) => {
    setLocalError('');
    const maxBytes = maxSizeMb * 1024 * 1024;
    const valid = [];

    for (const file of Array.from(incomingList || [])) {
      const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
      if (allowedExts.length > 0 && !allowedExts.includes(ext)) {
        setLocalError(`Format file "${file.name}" tidak didukung (${accept}).`);
        continue;
      }
      if (file.size > maxBytes) {
        setLocalError(
          `Ukuran file "${file.name}" melebihi batas maksimal ${maxSizeMb} MB.`,
        );
        continue;
      }
      valid.push(file);
    }

    if (valid.length > 0) {
      onChange?.(multiple ? [...files, ...valid] : [valid[0]]);
    }
  };

  const handleRemove = (index) => {
    const next = files.filter((_, i) => i !== index);
    onChange?.(next);
  };

  return (
    <div className={cn('space-y-2.5', className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!disabled) validateAndAdd(e.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-accent/30 px-4 py-5 text-center transition-colors cursor-pointer',
          dragActive && 'border-primary bg-primary/5',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <UploadCloud className="size-6 text-muted-foreground" />
        <p className="text-xs font-medium text-foreground">
          Klik untuk pilih file atau seret ke area ini
        </p>
        <p className="text-2xs text-muted-foreground">
          {helperText || `Format: ${accept} • Maksimal ${maxSizeMb} MB`}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            validateAndAdd(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {localError && (
        <p className="text-xs text-destructive" role="alert">
          {localError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="size-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {file.name}
                  </p>
                  {file.size ? (
                    <p className="text-2xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  ) : null}
                </div>
              </div>
              {!disabled && (
                <Button
                  type="button"
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  onClick={() => handleRemove(index)}
                  aria-label={`Hapus ${file.name}`}
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
