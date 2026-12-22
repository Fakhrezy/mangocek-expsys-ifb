import { cn } from '../../lib/utils';

export const Badge = ({ className, ...props }) => (
  <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium', className)} {...props} />
);
