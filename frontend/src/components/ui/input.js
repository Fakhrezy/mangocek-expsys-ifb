import { cn } from '../../lib/utils';

const dasar = 'w-full rounded-md border border-input bg-background px-3 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

export const Input = ({ className, ...props }) => <input className={cn(dasar, 'h-10', className)} {...props} />;

export const Textarea = ({ className, ...props }) => <textarea className={cn(dasar, 'min-h-24 py-2', className)} {...props} />;

export const Label = ({ className, children, ...props }) => (
  <label className={cn('text-sm font-medium', className)} {...props}>{children}</label>
);
