import { cn } from '../../lib/utils';

export const Table = ({ className, ...props }) => (
  <div className="relative w-full overflow-x-auto"><table className={cn('w-full text-sm', className)} {...props} /></div>
);
export const TableHeader = (props) => <thead {...props} />;
export const TableBody = ({ className, ...props }) => <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
export const TableRow = ({ className, ...props }) => <tr className={cn('border-b', className)} {...props} />;
export const TableHead = ({ className, ...props }) => <th className={cn('h-11 whitespace-nowrap px-4 text-left font-medium text-muted-foreground', className)} {...props} />;
export const TableCell = ({ className, ...props }) => <td className={cn('px-4 py-3 align-middle', className)} {...props} />;
