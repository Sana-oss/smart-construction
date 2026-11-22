// The access check of a whole part of the app, used by a layout (decision D11, slice 3, 22 Nov 2026). It decides what a MEMBER sees: the money
// screens need the owner's permission to see money; the owner's screens (editing money, phases, quantities, members, links) need the owner;
// an area screen needs a role that writes that area. The DATABASE decides for real (RLS, 0035): this only says so clearly, and a stale layout
// can never give more than the database does.
//
// It also marks the page read-only for someone who may not write money, phases or quantities: an element marked data-write (an «add» or
// «edit» button of those screens) is hidden by globals.css under [data-readonly="true"].

import type { ReactNode } from 'react';
import { canWriteArea, getSignedInUserId, type MemberRole, type WriteArea } from '@/modules/identity';
import { getMyProject } from '@/modules/projects';
import { NoAccess } from './NoAccess';

export type Need = 'money' | 'write' | 'owner' | { area: WriteArea };

export async function RequireAccess({ need, children }: { need?: Need; children: ReactNode }) {
  // Not signed in, or no project: the page itself sends them to sign in or to the wizard.
  if (!(await getSignedInUserId())) return children;
  const project = await getMyProject();
  if (!project) return children;
  const { access } = project;

  if (need === 'money' && !access.canSeeMoney) return <NoAccess kind="money" />;
  if (need === 'write' && !access.canWriteMoney) return <NoAccess kind="write" />;
  if (need === 'owner' && !access.isOwner) return <NoAccess kind="owner" />;
  if (typeof need === 'object') {
    // The owner and the old editor write everywhere; an engineer or a contractor only their areas.
    const may = access.canWriteMoney || ((access.role === 'engineer' || access.role === 'contractor') && canWriteArea(access.role as MemberRole, need.area));
    if (!may) return <NoAccess kind="area" />;
  }
  return <div data-readonly={access.canWriteMoney ? 'false' : 'true'}>{children}</div>;
}
