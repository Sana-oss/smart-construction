import type { ReactNode } from 'react';
import { RequireAccess } from '@/app/_shell/RequireAccess';

// Access (decision D11, slice 3): an area screen: the owner, or a member whose role writes it.
export default function Layout({ children }: { children: ReactNode }) {
  return <RequireAccess need={{ area: 'checklists' }}>{children}</RequireAccess>;
}
