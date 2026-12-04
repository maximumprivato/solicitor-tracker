import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn, safeUrl } from '@/lib/utils';

/** Every external link: https only, new tab, rel="noopener noreferrer". Renders nothing for bad/missing URLs. */
export function ExternalLink({ href, children, className, icon = true, ...rest }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string | null | undefined; children: ReactNode; icon?: boolean }) {
  const url = safeUrl(href);
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cn('inline-flex items-center gap-1 underline decoration-line underline-offset-4 hover:decoration-ink', className)} {...rest}>
      {children}
      {icon && <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
