import { readSpokenForm, type SpokenFormContext, type SpokenProposal } from '@/shared-kernel';
import type { VoiceFormReader } from '@/platform/ai/voice-proposal';
import { checkTaskVoice, TASK_SPOKEN, type TaskVoiceField } from '../domain/task-voice';

// Use case: from what the user said to a checked PROPOSAL for «مهمة جديدة» (owner's request of 6 Dec 2026). Never saves (R7).

export function buildTaskVoicePrompt(ctx: SpokenFormContext): string {
  return [
    'أنت تملأ نموذج «مهمة جديدة» في جدول مرحلة من مشروع بناء بيت في ليبيا، من جملة قالها المستخدم باللهجة الليبية أو بالعربية.',
    'أعد كائن JSON واحدًا فقط، بلا أي نص قبله أو بعده، بهذه المفاتيح، واترك المفتاح فارغًا "" إن لم يُذكر:',
    '{"title": "", "dueDate": ""}',
    'القواعد:',
    '- title: المهمة باختصار بكلمات المستخدم (مثل: جلب الحديد، الاتصال بالكهربائي).',
    `- dueDate: موعدها بصيغة YYYY-MM-DD إن ذُكر. «اليوم» = ${ctx.today}، «بكرة/غدًا» = ${ctx.tomorrow}. لا تكتب تاريخًا لم يُذكر.`,
    '- لا تخترع شيئًا لم يُقل.',
  ].join('\n');
}

export const taskVoiceReader = (ctx: SpokenFormContext): VoiceFormReader<SpokenProposal<TaskVoiceField>> => ({
  system: buildTaskVoicePrompt(ctx),
  check: (raw) => checkTaskVoice(raw),
  readLocally: (said) => readSpokenForm(said, TASK_SPOKEN, ctx),
});
