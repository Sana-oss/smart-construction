import type { InviteError, MemberRole } from '../domain/member-role';
import type { MemberFailure, StoredRole } from '../application/project-members';

// Arabic texts of «أعضاء المشروع» (design S03.1, S03.2; owner's decision D11, 21 Nov 2026). Engineering or legal claims: none.

export const roleTitleAr: Record<StoredRole, string> = {
  engineer: 'مهندس',
  contractor: 'مقاول',
  editor: 'محرر (قديم)',
  viewer: 'قارئ (قديم)',
};

export const roleNoteAr: Record<MemberRole, string> = {
  engineer: 'يقرأ كل شيء عدا المال، ويكتب الفحص والعيوب والخرسانة والصور والوثائق والمهام وجرد المواد',
  contractor: 'يقرأ كل شيء عدا المال، ويحدّث المهام والعيوب ويرفع الصور',
};

export const memberTextAr = {
  pageTitle: 'أعضاء المشروع',
  title: 'أعضاء المشروع',
  subtitle: (project: string) => `${project} · إدارة الوصول`,
  back: 'رجوع',
  ownerRow: 'مالك المشروع',
  intro: 'تُضبط صلاحية كل عضو وفق دوره في المشروع.',
  never: 'لا يرى العضو المال (الميزانية والمصروفات والعقود والأسعار) إلا إذا سمحت له أنت. ولا يُغيّر حالة المرحلة ولا بياناتها: هذا لك وحدك.',
  moneyOn: 'يرى المال',
  moneyOff: 'لا يرى المال',
  open: 'تعديل',
  openLabel: (name: string) => `تعديل صلاحية ${name}`,
  invite: 'دعوة عضو',
  empty: 'لا أعضاء بعد',
  emptyNote: 'ادعُ المهندس أو المقاول برقم هاتفه ليدخل بحسابه.',
  limit: (max: number) => `الحد الأقصى ${max} أعضاء.`,
  done: { added: 'أُضيف العضو.', changed: 'حُفظت الصلاحية.', removed: 'أُزيل العضو.' },
  failed: {
    not_allowed: 'لا تملك صلاحية تغيير هذا العضو.',
    unavailable: 'تعذّر تنفيذ ذلك الآن. حاول مرة أخرى.',
  },
  form: {
    title: 'دعوة عضو',
    subtitle: 'امنح العضو الوصول المناسب لدوره',
    phone: 'رقم هاتف العضو',
    phoneHint: 'يجب أن يكون مسجّلًا في ركيزة. يدخل العضو بحسابه هو، ولا يرى بياناتك الشخصية.',
    role: 'الدور',
    money: 'السماح له برؤية المال',
    moneyHint: 'الميزانية والمصروفات والعقود والدفعات والأسعار. الأفضل تركه مغلقًا إلا لمن تثق به في ذلك.',
    submit: 'إضافة العضو',
    saving: 'جارٍ الحفظ…',
  },
  edit: {
    title: (name: string) => name,
    subtitle: 'الدور والمال',
    save: 'حفظ',
    remove: 'إزالة العضو',
    removeLabel: (name: string) => `إزالة ${name} من المشروع`,
    removeConfirm: (name: string) => `إزالة «${name}» من المشروع؟ يفقد وصوله فورًا.`,
    notFound: 'هذا العضو ليس في المشروع.',
  },
} as const;

export const inviteErrorsAr: Record<InviteError, string> = {
  phone_required: 'اكتب رقم هاتف العضو.',
  phone_invalid: 'رقم هاتف ليبي غير صالح. مثال: 0912345678',
  role_required: 'اختر دور العضو.',
};

export const inviteFailedAr: Record<MemberFailure | 'no_project', string> = {
  no_account: 'لا يوجد حساب في ركيزة بهذا الرقم. اطلب من العضو أن يسجّل أولًا.',
  already_member: 'هذا الرقم عضو في المشروع من قبل. عدّل صلاحيته من القائمة.',
  is_owner: 'هذا رقمك أنت: أنت مالك المشروع ولا تُضاف عضوًا.',
  too_many: 'وصل المشروع إلى الحد الأقصى من الأعضاء. أزل عضوًا ثم أضف.',
  not_allowed: 'لا تملك صلاحية إضافة أعضاء إلى هذا المشروع.',
  rejected: 'رفضت قاعدة البيانات هذه القيم.',
  unavailable: 'تعذّرت الإضافة الآن. حاول مرة أخرى.',
  no_project: 'لا مشروع مفتوح. افتح مشروعًا من «مشاريعي».',
};
