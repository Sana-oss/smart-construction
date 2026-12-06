// Where the identity flow sends the user. The pages themselves come from the teammate's Figma designs.
export const HOME_PATH = '/';
export const SIGN_IN_PATH = '/sign-in';
export const SIGN_UP_PATH = '/sign-up';
// FR-ID-01: a new account goes home, and home sends an owner without a project to the wizard (FR-PRJ-01).
export const AFTER_SIGN_UP_PATH = HOME_PATH;
/** The owner's share links (3.11), and the public page a link opens (no sign-in). */
export const SHARE_PATH = '/share';
export const sharedReportPath = (token: string) => `/share/${token}`;
/** The members of the project (3.11 «أعضاء المشروع», S03.1), the invitation (S03.2) and one member's role and money flag. */
export const MEMBERS_PATH = '/members';
export const MEMBER_NEW_PATH = '/members/new';
export const memberPath = (userId: string) => `/members/${userId}`;
/** «الإعدادات» (design S04.1). */
export const SETTINGS_PATH = '/settings';
/** «حسابي» (FR-ID-10): the name, the phone number and the password. */
export const ACCOUNT_PATH = '/settings/account';
/** «عن ركيزة»: what the system does and does not do, and the running version. */
export const ABOUT_PATH = '/settings/about';
