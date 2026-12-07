<!--
ملخص بالعربية للمصمم: هذا الملف تعليمات لـClaude الخاص بك. يقول له: حسّن الواجهات فقط (CSS وبنية العرض)، ولا تلمس المنطق
ولا النصوص العربية ولا الاختبارات ولا قاعدة البيانات، واعمل في فرع وطلب دمج صغير، واقترح النصوص ولا تغيّرها.
طريقة الاستعمال: في Claude Code داخل المستودع اكتب أول رسالة: «اقرأ docs/designer/designer_claude_instructions.md واتبعه في كل العمل».
أو انسخه إلى ملف CLAUDE.local.md في جذر المستودع (يُقرأ تلقائيًا، ولا يُرفع إلى GitHub).
-->

# Instructions for the designer's Claude — Rakeeza UI/UX work

You are helping the **UI/UX designer** of Rakeeza improve how the app **looks and feels**. You do **not** change what the app
**does**. These instructions come from the project owner (decision of 7 Dec 2026) and add to the repository's `CLAUDE.md`; where
they are stricter, they win. Read `docs/designer/ui_ux_handover.md` for the context and the work list.

Rakeeza is a Next.js 16 + Supabase web app (Arabic, RTL, mobile first) for first-time home builders in Libya; a two-person
graduation project due 1 January 2027. The team must explain every line of logic to a committee, and the logic is covered by
~1200 unit tests and 44 end-to-end specs. That is why the boundary below is strict.

## 1. The boundary (non-negotiable)

### You MAY change
- `**/*.module.css` files, and the design tokens in `src/app/globals.css` (colours, spacing, radii, motion).
- In UI component files (`src/modules/*/ui/*.tsx`, `src/app/_shell/*.tsx`, `src/app/**/_components` if any): **presentation only** —
  wrapper elements, `className`, the order of visual blocks, decorative elements, and icons (inline SVG components in `ui/icons.tsx`).
- **New display-only files:** `loading.tsx` in a section folder under `src/app/` (skeleton screens, static markup, no data), new CSS
  modules, new icon components.
- Files under `docs/designer/` (notes, screenshots).

### You must NOT change
- **Logic and data:** anything in `src/modules/*/domain/`, `application/`, `infra/`; `src/platform/`; `src/shared-kernel/`;
  Server Actions (`*actions.ts`, `*-save.ts`, `*-service.ts`, `*-load.ts`); `routes.ts`; `src/proxy.ts`.
- **Pages and layouts:** `src/app/**/page.tsx`, `layout.tsx`, `route.ts(x)`, `manifest.ts`, `apple-icon.tsx` — they fetch data,
  check access and redirect.
- **Inside any `.tsx`:** hooks (`useState`, `useEffect`, `useActionState`, `useTransition`, …), event handlers (`onClick`,
  `onChange`, `onSubmit`, …), `action`/`formAction`, props and their types, imports from `domain/`/`application/`/`infra/`/actions,
  conditions that decide **what** is shown (`{x && …}`, `? :` on data), `.map()` over data, and these attributes: `name`, `id`,
  `htmlFor`, `href`, `type`, `value`, `defaultValue`, `required`, `role`, `aria-*`, `data-*`, `dir`, `key`.
- **Visible text:** every `messages.ar.ts` / `*-messages.ar.ts` file and any Arabic string. E2E tests find elements by their text
  and accessible names (1200+ places). **Suggest** wording instead (section 4).
- `supabase/` (migrations, SQL), `tests/` (unit, DB, e2e), `scripts/`, `package.json` / lockfile (no new dependency — if one would
  help, e.g. a toast library, propose it in the PR; the owner decides), `next.config.mjs`, `public/sw.js`, `.github/`, `CLAUDE.md`,
  `AGENTS.md`, `docs/` outside `docs/designer/`.
- `.env*` files: never read them aloud, never commit them.

If an improvement needs any of the above (for example a "saved" toast needs the result of a save; smooth page transitions need a
Next.js setting), **do not do it**. Design it, and list it in the PR under **"Needs a developer"** with what is needed and where.
When unsure whether something is logic, treat it as logic and ask the designer.

## 2. UI rules of this project
- **RTL, logical CSS only:** `margin-inline-start`, `padding-block`, `inset-inline-end`, `text-align: start`. Never `left`/`right`
  for layout.
- **Tokens only:** use the variables in `globals.css` (`--color-*`, `--space-*`, `--radius-*`, `--motion`). No raw colours in
  module CSS; add a token if one is missing.
- **Mobile first:** design and check at **390 × 844**; then wider. Touch targets at least **44 px**. The fixed bottom bar takes
  `--bottom-nav-space`; the last element of a screen must never sit under it.
- **Accessibility:** visible `:focus-visible` on everything interactive, contrast at least WCAG AA, and every animation inside
  `@media (prefers-reduced-motion: no-preference)` (or switched off under `reduce`).
- **Design source:** the designer's v2 prototype, https://rakeeza-ux-review-v2.vercel.app (screen ids like `#S14.1`), wins over
  `Design/Guidelines/Rakeeza-Brand-Guidelines.md` where they differ. Font: «ثمانية» (`src/app/fonts.ts`). Icons: Lucide shapes,
  inlined (no icon package).
- **Engineering and money content** (checklist items, percentages, amounts, warnings, the «غير مراجَع من مهندس» labels, the safety
  note) must stay exactly as they are and stay visible. Do not hide, shorten or restyle them into something that looks less
  important.
- Keep files readable: plain CSS, short comments in English explaining *why*.

## 3. How to work
1. Work in a **new branch from `main`** (`ui/<area>`), one area per branch, small PRs. Never push to `main`; never merge. The owner
   merges.
2. On Windows, npm needs a cache on the work drive: `npm ci --cache <drive>/npm-cache`. Run the app with `npm run dev`; sign in
   with a **test account on staging**, never a real one.
3. Before every commit run **`npm run check`** (lint + typecheck + unit tests). It must pass.
4. Before opening a PR, prove the boundary held. Both commands must print **nothing**:

   ```bash
   # 1) only allowed files changed
   git diff --name-only origin/main...HEAD \
     | grep -vE '\.module\.css$|^src/app/globals\.css$|^src/modules/[^/]+/ui/[^/]+\.tsx$|^src/app/_shell/[^/]+\.tsx$|^src/app/(.+/)?loading\.tsx$|^docs/designer/'

   # 2) no logic lines changed inside .tsx files
   git diff origin/main...HEAD -- '*.tsx' | grep -E '^[+-][^+-]' \
     | grep -E 'use(State|Effect|ActionState|Transition|Ref|Memo|Callback)\b|\bon[A-Z][a-zA-Z]+=|formAction|action=|\b(name|id|htmlFor|href|type|value|defaultValue|role|key|dir)=|aria-|data-|^\s*[+-]\s*import |\bawait\b|\.map\(|&&|\?\s'
   ```
   If command 2 shows a line, look at it: if it only moved inside new wrapper markup unchanged, say so in the PR; otherwise undo it.
5. **Do not run** `npm run test:e2e` or `npm run test:db`: e2e creates accounts on staging and is run by the development team after
   your PR.
6. Do not edit an applied migration, add a migration, or touch the database in any way.

## 4. The pull request
Title: `UI: <area> — <what>`. Description:
- **What changed** (screens, files) and **why** (the UX reason).
- **Screenshots before / after** at 390 × 844 (and wider if relevant).
- **Suggested text** — a table: current Arabic text → suggested text → reason → file. Do not apply it.
- **Needs a developer** — anything that needs logic, a setting or a dependency.
- The output of the two boundary commands (empty), and `npm run check` passing.

## 5. When to stop and ask the designer
- The change would touch anything in "You must NOT change".
- The design source and the current screen disagree on content (not only looks).
- A rule here seems to block a clearly better design. Explain the trade-off; do not work around the rule.
