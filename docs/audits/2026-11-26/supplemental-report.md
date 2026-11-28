# Supplemental whole site and project audit

Date: 2026-11-26  
Scope: Remaining authenticated account and course flows, admin sections, and a fresh over-engineering scan. Previously inspected storefront, checkout, contact, newsletter, and legal pages are summarized in [the earlier audit](report.md) and were not repeated. This report supersedes its earlier ?authentication was not attempted? and ?admin not fully audited? notes.

## Walkthrough

1. **Sign in and account profile ? Healthy.** Signed in with the demo account supplied by the site owner. The account profile loaded and exposed the three learning portal tabs. No profile edits were made.
2. **Course history ? Mixed.** Three active course entries appear with bought dates, search, and a page-size control. One entry reports **0% / 0 lessons** despite being active.
3. **Course view, working example ? Healthy.** ?Aphrodite?s Kiss of Beauty ritual? opens with its YouTube player, lesson text, and course navigation.
4. **Course view, failed example ? Blocked.** The active ?Monthly check-in? course link opens an ?Access paused? page with `Edge Function returned a non-2xx status code`. The user is not given a retry or support action; only ?Return home.? This blocks access to an active course and should be investigated first.
5. **Meetings ? Mixed.** The account shows three sessions awaiting schedule, with a clear ?Schedule session? action and ?Date to be confirmed? status. Verify whether these are intentionally pending; no scheduling action was taken.
6. **Purchase history ? Healthy, read-only.** Six purchase records loaded with product, date, payment provider, and delivery state. No purchase or delivery action was triggered.
7. **Admin ? Mixed.** Dashboard, analytics, content audit, website, FAQs, newsletter editor/history, offer popup, products, courses/curriculum, checkout content, comments, reviews, fulfillment, and legal documents were inspected in the authenticated admin. No settings were saved, emails sent, access granted, or financial actions performed.

## Findings

### High ? active course access fails

The course history marks ?Monthly check-in? active, but its access link returns an Edge Function error. The same account can open another active course, so the failure is isolated to at least one course/access record or its related function response. Confirm the edge function logs and access record before changing the UI message.

### Medium ? course has no lessons to show

The history card reports 0 of 0 lessons and 0% for the active ?Monthly check-in? course. The same course?s access request fails, so the displayed zero lesson count may be a consequence of course data not loading; verify course curriculum and API response together rather than treating 0/0 as real progress.

### Medium ? product image missing on a product row

The first product row (?SP rampage ebook?) displays a broken thumbnail. Verify the stored image URL/object and add a useful fallback when an image cannot load.

### Medium ? active video lesson has no source configured

The expanded ?Menstrual phase? lesson is marked as a video file, but its private storage path and external file URL are both empty. An active lesson with no media source cannot deliver its video; either configure the media or flag it as incomplete before publication.

### Medium ? fixed admin controls cover editable content

The sticky admin header and save controls overlap the content while scrolling. Add enough scroll offset/padding or reposition the sticky controls so the focused field and its save action remain visible together.

### Medium ? configured popup image is absent in the public popup

The Offer Popup admin view has an image configured, while the public ?your latest offer? dialog captured in this run showed its title, checkbox, and CTA without the image. Verify the public dialog?s image rendering and its responsive behavior.

## Project simplification scan

Previously reported dependency removals were completed, so they are not repeated here. These are additional candidates from the current source scan; nothing was changed:

- delete: Remove unreferenced `react-hook-form` and `tw-animate-css`; no project import or stylesheet use was found. [package.json]
- delete: Remove the unused `ThemeProvider` wrapper and its sole dependency, `@material-tailwind/react`; no Material Tailwind components were found. [src/main.jsx]
- delete: Remove the explicitly unused three-line stylesheet entry. [src/index.css]

net: -10 lines, -3 deps possible.

## Limits

This was a visual and accessibility-tree walkthrough at the available desktop viewport. I did not complete keyboard-only navigation, screen-reader testing, zoom/reflow, mobile review, measured color contrast, video playback, course completion, or end-to-end backend diagnosis. The course failure is an observed result from the local app; the Edge Function cause was not determined. Purchase history was read only, and no profile/account data was included in report screenshots.
