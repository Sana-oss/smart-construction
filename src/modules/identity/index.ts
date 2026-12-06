// Public API of the identity module. Other code imports ONLY from "@/modules/identity".
// Owns tables: profiles, project_members, shared_reports (architecture §4.3).

// Domain (pure, safe anywhere, including Client Components for instant form feedback)
export { normalizeLibyanMobile, LIBYAN_MOBILE_PREFIXES } from './domain/phone';
export {
  validateSignUp,
  validateSignIn,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  type FieldError,
  type CredentialsField,
} from './domain/credentials';
export { OTP_LENGTH } from './domain/otp';
export {
  validateIdentityDocument,
  normalizeNationalId,
  normalizePassportNumber,
  PASSPORT_MIN_LENGTH,
  PASSPORT_MAX_LENGTH,
  type Nationality,
  type IdentityDocument,
} from './domain/identity-document';

// Messages (Arabic) for forms and screens
export { fieldMessagesAr, failureMessagesAr, signInTextAr, signUpTextAr, welcomeTextAr, sessionTextAr } from './ui/messages.ar';

// UI components and session lookup for pages
export { SignInForm } from './ui/SignInForm';
export { SignUpForm } from './ui/SignUpForm';
export { WelcomeScreen } from './ui/WelcomeScreen';
export { SignOutButton } from './ui/SignOutButton';
export { getSignedInUserId, getMyFirstName } from './ui/session';
export { firstName } from './domain/display-name';

// Server Actions for the auth pages (FR-ID-01). Use with React's useActionState.
export { signUpAction, signInAction, verifyPhoneAction, signOutAction, type AuthFormState } from './ui/actions';
export { HOME_PATH, SIGN_IN_PATH, SIGN_UP_PATH, AFTER_SIGN_UP_PATH } from './ui/routes';

// The read-only share link for the engineer (3.11, FR-ID-04, UC-28; owner's decisions of 21 Nov 2026)
export { ShareLinks } from './ui/ShareLinks';
export { SharedReport, SharedInvalid } from './ui/SharedReport';
export { makeShareLink, getShareLinks, cancelShareLink, getSharedReport } from './ui/share-save';
export { SHARE_PATH, sharedReportPath } from './ui/routes';
export { shareTextAr, shareErrorsAr, shareFailedAr, sharedTextAr } from './ui/share-messages.ar';
export type { ShareFormState } from './ui/share-form-state';
export type { ShareLinkRow } from './application/share-links';

// Project members and roles (3.11 «أعضاء المشروع», S03.1/S03.2, FR-ID-03; owner's decision D11 of 21 Nov 2026)
export { MembersList } from './ui/MembersList';
export { MemberInviteForm } from './ui/MemberInviteForm';
export { MemberEditForm } from './ui/MemberEditForm';
export { MemberRemoveButton } from './ui/MemberRemoveButton';
export { MemberScreen } from './ui/MemberScreen';
export { getProjectMembers, inviteProjectMember, changeProjectMember, removeProjectMember, leaveProjectAsMember } from './ui/member-save';
export { MEMBERS_PATH, MEMBER_NEW_PATH, memberPath } from './ui/routes';
export { memberTextAr, inviteErrorsAr, inviteFailedAr, roleTitleAr, roleNoteAr } from './ui/member-messages.ar';
export { MEMBER_ROLES, MAX_MEMBERS, canWriteArea, type MemberRole, type WriteArea } from './domain/member-role';
export type { MemberFormState } from './ui/member-form-state';
export type { MemberRow } from './application/project-members';

// «الإعدادات» (design S04.1; owner's decision of 22 Nov 2026)
export { SettingsScreen } from './ui/SettingsScreen';
export { settingsTextAr } from './ui/settings-messages.ar';
export { SETTINGS_PATH } from './ui/routes';

// «حسابي» (FR-ID-10): the name, the phone number and the password.
export { AccountScreen } from './ui/AccountScreen';
export { loadAccount } from './ui/account-load';
export { accountTextAr } from './ui/account-messages.ar';
export { ACCOUNT_PATH } from './ui/routes';

// «عن ركيزة» (6 Dec 2026): the safety note and the running version.
export { AboutScreen } from './ui/AboutScreen';
export { aboutTextAr } from './ui/settings-messages.ar';
export { appVersion, type AppVersion } from './domain/app-version';
export { ABOUT_PATH } from './ui/routes';
