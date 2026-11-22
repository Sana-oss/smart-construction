import type { ReactNode } from 'react';
import { RequireAccess } from '@/app/_shell/RequireAccess';

// Access (decision D11, slice 3): only marks the page read-only for someone who may not write money or quantities.
export default function Layout({ children }: { children: ReactNode }) {
  return <RequireAccess>{children}</RequireAccess>;
}
