import { describe, expect, it } from 'vitest';
import { toDueAlerts } from './reporting-store';

describe('toDueAlerts', () => {
  it('reads the view row: the JSON lists with amounts kept as text, a list that is off stays null', () => {
    const a = toDueAlerts({
      project_id: 'p1',
      project_name: 'مشروع',
      email: 'o@example.com',
      today: '2026-12-06',
      tasks: '[{"title": "مهمة", "due": "2026-12-05", "overdue": true}]',
      tasks_count: '1',
      payments: null,
      payments_count: '0',
      payments_total_lyd: null,
    });
    expect(a).toEqual({
      projectId: 'p1',
      projectName: 'مشروع',
      email: 'o@example.com',
      today: '2026-12-06',
      tasks: [{ title: 'مهمة', due: '2026-12-05', overdue: true }],
      tasksCount: 1,
      payments: null,
      paymentsCount: 0,
      paymentsTotalLyd: null,
    });
    const b = toDueAlerts({ ...{ project_id: 'p', project_name: 'م', email: 'e@x.y', today: '2026-12-06', tasks: null, tasks_count: '0' },
      payments: '[{"creditor": "مورد", "amount": "1500.250", "due": "2026-12-08", "overdue": false}]', payments_count: '1', payments_total_lyd: '1500.250' });
    expect(b.payments).toEqual([{ creditor: 'مورد', amount: '1500.250', due: '2026-12-08', overdue: false }]);
  });
});
