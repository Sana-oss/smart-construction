import type { ReactNode } from 'react';
import { RequireAccess } from '@/app/_shell/RequireAccess';

// Access (decision D11, slice 3): the money screens: a member needs the owner's permission to see money.
export default function Layout({ children }: { children: ReactNode }) {
  return <RequireAccess need="money">{children}</RequireAccess>;
}
