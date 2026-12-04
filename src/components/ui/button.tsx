import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 min-h-11 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Ink text on vermilion: 5.6:1, meets AA (white on vermilion would be 3.3:1).
        primary: 'bg-accent text-[#14110F] hover:bg-accent/90 font-semibold',
        ink: 'bg-ink text-bg hover:bg-ink/90',
        outline: 'border border-line bg-bg hover:bg-soft',
        ghost: 'hover:bg-soft',
        danger: 'bg-danger text-white hover:bg-danger/90 dark:text-[#120D0B]',
        link: 'underline underline-offset-4 hover:no-underline min-h-0 px-0',
      },
      size: {
        sm: 'h-11 px-3 text-sm',
        md: 'h-11 px-4 text-[15px]',
        lg: 'h-12 px-5 text-base',
        icon: 'size-11',
      },
    },
    defaultVariants: { variant: 'outline', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return <Comp ref={ref} type={asChild ? undefined : (type ?? 'button')} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = 'Button';
