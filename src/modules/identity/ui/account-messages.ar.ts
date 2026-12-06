// Arabic texts of «حسابي» (FR-ID-10, owner's decisions of 7 Dec 2026). The field error messages are fieldMessagesAr (messages.ar.ts).

import { PASSWORD_MIN_LENGTH } from '../domain/credentials';

export const accountTextAr = {
  pageTitle: 'حسابي',
  title: 'حسابي',
  subtitle: 'اسمك ورقم هاتفك وكلمة المرور',
  back: 'رجوع',
  details: {
    title: 'بياناتي',
    fullName: 'الاسم الكامل',
    fullNameHint: 'يظهر في الترحيب وفي قائمة أعضاء المشروع.',
    phone: 'رقم الهاتف',
    phoneHint: 'رقم الهاتف هو اسم الدخول، ولا يمكن تغييره من التطبيق.',
    noPhone: 'غير متاح',
    save: 'حفظ الاسم',
    saving: 'جارٍ الحفظ…',
    saved: 'حُفظ الاسم.',
    notSaved: 'تعذّر حفظ الاسم. حاول مرة أخرى.',
  },
  password: {
    title: 'تغيير كلمة المرور',
    current: 'كلمة المرور الحالية',
    next: 'كلمة المرور الجديدة',
    nextHint: `${PASSWORD_MIN_LENGTH} أحرف على الأقل.`,
    confirm: 'تأكيد كلمة المرور الجديدة',
    note: 'بعد التغيير يبقى دخولك على هذا الهاتف، وتُسجَّل أجهزتك الأخرى خارجًا.',
    save: 'تغيير كلمة المرور',
    saving: 'جارٍ التغيير…',
    saved: 'تغيّرت كلمة المرور. سُجّل خروج أجهزتك الأخرى.',
  },
} as const;
