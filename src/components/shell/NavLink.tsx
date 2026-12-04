'use client';

import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { navHref, type NavItem } from './nav';

type Props = { item: NavItem; className?: string; children: ReactNode; 'aria-current'?: 'page' };

function SearchAwareLink({ item, ...rest }: Props) {
  const search = useSearchParams();
  return <Link href={navHref(item, search)} {...rest} />;
}

/**
 * Nav link that carries the current filters between Firms, Board and Calendar.
 * Reading the query string is isolated behind Suspense so the rest of the page
 * can still be rendered on the server.
 */
export function NavLink(props: Props) {
  const { item, ...rest } = props;
  return (
    <Suspense fallback={<Link href={item.href} {...rest} />}>
      <SearchAwareLink {...props} />
    </Suspense>
  );
}
