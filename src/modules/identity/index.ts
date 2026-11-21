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
