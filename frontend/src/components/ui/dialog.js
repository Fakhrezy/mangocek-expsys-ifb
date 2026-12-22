import { Dialog as D } from 'radix-ui';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export const overlayClass = 'fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0';
export const contentClass = 'fixed left-1/2 top-1/2 z-50 grid max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-lg border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95';

export const Dialog = D.Root;

export const DialogContent = ({ className, children, ...props }) => (
  <D.Portal>
    <D.Overlay className={overlayClass} />
    <D.Content className={cn(contentClass, className)} {...props}>
      {children}
      <D.Close className="absolute right-3 top-3 grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Tutup">
        <X className="size-4" />
      </D.Close>
    </D.Content>
  </D.Portal>
);

export const DialogTitle = ({ className, ...props }) => <D.Title className={cn('text-lg font-semibold leading-tight', className)} {...props} />;
export const DialogDescription = ({ className, ...props }) => <D.Description className={cn('text-sm text-muted-foreground', className)} {...props} />;
