import { AlertDialog as A } from 'radix-ui';
import { buttonVariants } from './button';
import { contentClass, overlayClass } from './dialog';

// Tombol pemicu diberikan sebagai children.
export default function Konfirmasi({ judul, deskripsi, aksi, bahaya, onConfirm, children }) {
  return (
    <A.Root>
      <A.Trigger asChild>{children}</A.Trigger>
      <A.Portal>
        <A.Overlay className={overlayClass} />
        <A.Content className={contentClass}>
          <A.Title className="text-lg font-semibold">{judul}</A.Title>
          <A.Description className="text-sm text-muted-foreground">{deskripsi}</A.Description>
          <div className="flex justify-end gap-2">
            <A.Cancel className={buttonVariants({ variant: 'outline' })}>Batal</A.Cancel>
            <A.Action className={buttonVariants({ variant: bahaya ? 'destructive' : 'default' })} onClick={onConfirm}>{aksi}</A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
