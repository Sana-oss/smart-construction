import { describe, expect, it } from 'vitest';
import { changeProjectStatus, listMyProjects, resolveMyProject } from './my-projects';
import type { MyProject, ProjectGateway, ProjectSummary } from './project-gateway';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const project = (id: string) => ({ id, name: `p-${id.slice(0, 1)}` }) as unknown as MyProject;
const summary = (id: string, status: 'active' | 'archived', myRole: ProjectSummary['myRole'] = 'owner'): ProjectSummary => ({
  id,
  name: id,
  city: null,
  status,
  currentPhaseName: null,
  createdAt: '',
  myRole,
  canOpen: true,
});

function gw(over: Partial<ProjectGateway>): ProjectGateway {
  return {
    activeProjectIds: async () => [],
    projectById: async (id: string) => project(id),
    listProjects: async () => [],
    setProjectStatus: async () => ({ status: 'updated' }),
    ...over,
  } as unknown as ProjectGateway;
}

describe('resolveMyProject', () => {
  it('no project: none', async () => {
    expect(await resolveMyProject(gw({}), null)).toEqual({ kind: 'none' });
  });
  it('the saved one when it is among the active ones', async () => {
    const r = await resolveMyProject(gw({ activeProjectIds: async () => [A, B] }), B);
    expect(r).toEqual({ kind: 'project', project: project(B) });
  });
  it('a saved value that is not an id is ignored', async () => {
    expect(await resolveMyProject(gw({ activeProjectIds: async () => [A, B] }), 'x;drop')).toEqual({ kind: 'pick' });
  });
  it('one active project: it', async () => {
    expect(await resolveMyProject(gw({ activeProjectIds: async () => [A] }), null)).toEqual({ kind: 'project', project: project(A) });
  });
  it('listed but unreadable now: pick', async () => {
    expect(await resolveMyProject(gw({ activeProjectIds: async () => [A], projectById: async () => null }), null)).toEqual({ kind: 'pick' });
  });
});

describe('listMyProjects', () => {
  it('splits active and archived, and says whether one more may be added', async () => {
    const four = [A, B, 'c', 'd'].map((i) => summary(i, 'active'));
    const v = await listMyProjects(gw({ listProjects: async () => [...four, summary('z', 'archived')] }));
    expect(v.active).toHaveLength(4);
    expect(v.archived).toHaveLength(1);
    expect(v.canAdd).toBe(true);
    const five = [...four, summary('e', 'active')];
    expect((await listMyProjects(gw({ listProjects: async () => five }))).canAdd).toBe(false);
  });
  it('a project the owner was only invited to does not count against the limit of five', async () => {
    const four = [A, B, 'c', 'd'].map((i) => summary(i, 'active'));
    const v = await listMyProjects(gw({ listProjects: async () => [...four, summary('e', 'active', 'engineer')] }));
    expect(v.canAdd).toBe(true);
  });
});

describe('changeProjectStatus', () => {
  it('refuses an id that is not a uuid without asking the database', async () => {
    let asked = false;
    const r = await changeProjectStatus(gw({ setProjectStatus: async () => ((asked = true), { status: 'updated' }) }), 'nope', 'archived');
    expect(r).toEqual({ status: 'failed', reason: 'not_allowed' });
    expect(asked).toBe(false);
  });
  it('passes the answer of the database', async () => {
    expect(await changeProjectStatus(gw({}), A, 'archived')).toEqual({ status: 'updated' });
    const r = await changeProjectStatus(gw({ setProjectStatus: async () => ({ status: 'failed', reason: 'too_many_projects' }) }), A, 'active');
    expect(r).toEqual({ status: 'failed', reason: 'too_many_projects' });
  });
});
