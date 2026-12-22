import { Accordion as A } from 'radix-ui';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Accordion = A.Root;
export const AccordionItem = ({ className, ...props }) => <A.Item className={cn('border-b last:border-b-0', className)} {...props} />;

export const AccordionTrigger = ({ className, children, ...props }) => (
  <A.Header className="flex">
    <A.Trigger className={cn('flex flex-1 items-center gap-4 rounded-md py-4 text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&[data-state=open]>svg]:rotate-180', className)} {...props}>
      {children}
      <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200" />
    </A.Trigger>
  </A.Header>
);

export const AccordionContent = ({ className, children, ...props }) => (
  <A.Content className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" {...props}>
    <div className={cn('pb-5', className)}>{children}</div>
  </A.Content>
);
