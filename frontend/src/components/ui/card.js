import { cn } from '../../lib/utils';

export const Card = ({ className, ...props }) => <div className={cn('rounded-lg border bg-card text-card-foreground', className)} {...props} />;
export const CardHeader = ({ className, ...props }) => <div className={cn('flex flex-col gap-1.5 p-6', className)} {...props} />;
export const CardTitle = ({ className, children, ...props }) => <h2 className={cn('text-lg font-semibold leading-tight', className)} {...props}>{children}</h2>;
export const CardDescription = ({ className, ...props }) => <p className={cn('text-sm text-muted-foreground', className)} {...props} />;
export const CardContent = ({ className, ...props }) => <div className={cn('p-6 pt-0', className)} {...props} />;
