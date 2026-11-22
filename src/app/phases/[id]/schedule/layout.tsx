import type { ReactNode } from 'react';
import { RequireAccess } from '@/app/_shell/RequireAccess';

// Access (decision D11, slice 3): the owner's own screens.
export default function Layout({ children }: { children: ReactNode }) {
  return <RequireAccess need="owner">{children}</RequireAccess>;
}
