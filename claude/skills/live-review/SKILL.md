---
name: live-review
description: Live review of a UI change in a visible Playwright window that Claude drives and the user watches, one check at a time, always at tablet and desktop size. Use whenever the user must look at or validate something on screen ("review live", "show me", "let's validate", "check it together", after any visible change), or when the user says /live-review.
---

# Live review: Claude opens it, the user validates

Set by the user on 2026-12-22: "when we review stuff live, you open them yourself on the playwright
and i validate" and "this time i will specifically watch it (both tablet and desktop always)".
During a live review this replaces "tell the user where to click" and lifts any older rule that the
Playwright window must stay hidden. Claude's own measurements and self-checks stay headless.

## Rules

1. ONE visible browser window with TWO tabs: tablet first (1194x834, landscape, touch
   emulated), then desktop (the full maximised window, never
   a fixed size: user, 2026-12-22, "full normal screen"). The tab titles start with [TABLET] and [DESKTOP]. Every check is prepared in BOTH tabs, in the same state.
2. ONE check at a time. Put both tabs in the exact state to judge (page, modal open, picker open,
   filter set, row selected), say in one line what to look at, then wait. The user answers "ok" or
   what is wrong. Only then move both tabs to the next check.
3. Claude does the clicks. The user is never asked to navigate or click to reach a state.
4. Check it headless yourself BEFORE showing it. Never show a state you have not verified.
5. Announce the list of checks first (at most 5, numbered), and restate "check N of M" each time.
6. Something wrong: fix it live, re-run the same step, show the same check again. No tests during
   the round (see "UI work: live first" in the workflow rule); one tests and docs pass after the
   user's final ok.
7. Never type a password into a step file, a log or the chat. Use the project's saved session
   (storage state) and its documented login method; a project memory says which.
8. Leave the window open between checks. Stop the browser process only at the end of the review,
   and only the process you started.

## Tool (in this skill's folder)

Start the browser once, in the background (it stays alive and prints `READY`):

```bash
node ~/.claude/skills/live-review/live-review.mjs <repo> \
  --dir=<scratchpad>/live --base=<app url> --state=<storageState.json>
# optional: --tablet=1194x834
```

`<repo>` is the project whose `node_modules/playwright` is used. Work files go in the session
scratchpad, never in the repo.

One check = one step file, run with:

```bash
node ~/.claude/skills/live-review/run-step.mjs <scratchpad>/live <step.mjs> [timeoutSeconds]
```

A step file exports one function. `both` runs the same action in the tablet tab, then the desktop
tab, and returns both results; `tablet` and `desktop` are the Playwright pages.

```js
export default async ({ both, tablet, desktop, base, context }) =>
    both(async (page) => {
        await page.goto(base + '/admin/costs', { waitUntil: 'networkidle' });
        if (page.url().includes('/login')) return 'SESSION EXPIRED';
        await page.getByRole('button', { name: 'Add Cost' }).first().click();
        return page.title();
    });
```

- Return facts from the step (URL, a label, a count) and read them before speaking.
- `SESSION EXPIRED`: log in again with the project's method, restart the browser with the new state.
- Theme: set what the user uses (a cookie or localStorage key, per project) in a first step.
- End a step with the tab the user should start on in front: `await tablet.bringToFront()`.

## Message format for each check

```
Check 2 of 4: <what is on screen, in both tabs>.
Look at: <the one thing to judge>.
Reply ok, or say what is wrong.
```
