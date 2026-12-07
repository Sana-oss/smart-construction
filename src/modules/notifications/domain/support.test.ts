import { describe, expect, it } from 'vitest';
import { buildSupportMail, validateSupportMessage } from './support';

describe('validateSupportMessage (FR-NTF-08)', () => {
  it('accepts a known kind and trims the message', () => {
    expect(validateSupportMessage({ kind: 'problem', message: '  الصفحة لا تفتح عندي  ' })).toEqual({
      ok: true,
      value: { kind: 'problem', message: 'الصفحة لا تفتح عندي' },
    });
  });

  it('needs a kind and a message of at least 10 characters', () => {
    expect(validateSupportMessage({ kind: 'other', message: 'قصير' })).toEqual({
      ok: false,
      errors: [
        { field: 'kind', code: 'kind_required' },
        { field: 'message', code: 'too_short' },
      ],
    });
  });

  it('refuses a message over 2000 characters', () => {
    const r = validateSupportMessage({ kind: 'question', message: 'ا'.repeat(2001) });
    expect(r).toEqual({ ok: false, errors: [{ field: 'message', code: 'too_long' }] });
  });
});

describe('buildSupportMail', () => {
  it('tells the team what, who, where and which version, without any identity number', () => {
    const mail = buildSupportMail(
      'team@example.com',
      { kind: 'suggestion', message: 'أقترح تقريرًا شهريًا' },
      { fullName: 'سارة علي', phone: '0912345678', projectName: 'بيت العائلة', roleAr: 'المالك', appVersion: '0.1.0 (abc1234)' },
      '7 ديسمبر 2026، 3:15 م',
    );
    expect(mail.to).toBe('team@example.com');
    expect(mail.subject).toBe('ركيزة · اقتراح من سارة علي');
    expect(mail.text).toContain('الهاتف: 0912345678');
    expect(mail.text).toContain('المشروع: بيت العائلة (المالك)');
    expect(mail.text).toContain('النسخة: 0.1.0 (abc1234)');
    expect(mail.text).toContain('أقترح تقريرًا شهريًا');
  });

  it('writes a dash when the phone is unknown', () => {
    const mail = buildSupportMail('t@example.com', { kind: 'question', message: 'سؤال عن الميزانية' }, { fullName: '', phone: null, projectName: 'م', roleAr: 'مهندس', appVersion: '0.1.0' }, 'الآن');
    expect(mail.text).toContain('الهاتف: —');
    expect(mail.subject).toBe('ركيزة · سؤال من مستخدم');
  });
});
