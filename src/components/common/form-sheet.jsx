import { LoaderCircleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

/**
 * Standardized right-side drawer form shell with sticky header/footer and submit loading state.
 */
export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  submitLabel = 'Simpan',
  cancelLabel = 'Batal',
  submitting = false,
  formId,
  onSubmit,
  sizeClass = 'sm:max-w-[560px]',
  footerLeft,
  children,
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className={cn(
          'gap-0 inset-3 sm:inset-5 border start-auto h-auto rounded-lg p-0 w-[calc(100vw-1.5rem)] [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5',
          sizeClass,
        )}
      >
        <SheetHeader className="border-b border-border py-4 px-5 text-start">
          <SheetTitle className="font-semibold text-base">{title}</SheetTitle>
          {description && (
            <SheetDescription className="text-xs">{description}</SheetDescription>
          )}
        </SheetHeader>

        <SheetBody className="p-0 grow min-h-0">
          <ScrollArea className="h-[calc(100dvh-11rem)]">
            <div className="p-5">{children}</div>
          </ScrollArea>
        </SheetBody>

        <SheetFooter className="flex flex-row items-center justify-between border-t border-border py-3.5 px-5 gap-2">
          <div>{footerLeft}</div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange?.(false)}
            >
              {cancelLabel}
            </Button>
            <Button
              type={formId ? 'submit' : 'button'}
              form={formId}
              variant="mono"
              disabled={submitting}
              onClick={formId ? undefined : onSubmit}
            >
              {submitting && (
                <LoaderCircleIcon className="size-4 animate-spin" />
              )}
              {submitLabel}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
