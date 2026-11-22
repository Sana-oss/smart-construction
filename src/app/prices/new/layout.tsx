import type { ReactNode } from 'react';
import { RequireAccess } from '@/app/_shell/RequireAccess';

// Access (decision D11, slice 3): editing money, phases or quantities: the owner's (and the old editor's).
export default function Layout({ children }: { children: ReactNode }) {
  return <RequireAccess need="write">{children}</RequireAccess>;
}
