# Workflow: design first, validate, then one step per screen

Default for every non-trivial request. "Non-trivial" = new feature, layout change, schema or data
change, infra change, anything touching more than one file.

## Ceremony (default on)

1. **Confirm understanding.** Ask questions ONE screen at a time (AskUserQuestion, one question per
   call), each with context and a recommended option listed first and marked "(Recommended)".
2. **Layout changes: ASCII mockup first.** Put the mockup in the option preview, not in chat prose.
   Then ask whether to render it as an Artifact page or take screenshots. Never render before asking.
3. **Recommend.** Every decision point comes with your recommendation and a one-line reason.
   "What do you suggest" is never answered with a neutral list.
4. **Wait for explicit validation** of the design before any file, config, commit or migration changes.
   Use `/design-first` as the mode name.
5. **Execute with `/step-by-step`:** one step per message, with what / why / expected result /
   how to verify, then wait for the OK. Restate "step N of M" each time.

- A change to what the user SEES (layout, position, grouping, wording, colour, size) is never
  trivial, even as a follow-up round on an open PR and even when the request sounds precise.
  It gets: a one-line restatement, the open questions (one screen each), an ASCII mockup in the
  option preview (or, under "live first" below, the live page), explicit validation. Only then
  the agent brief.
- Any word that needs interpreting ("grouped by page", "the name", "more readable") is a question,
  not an assumption.

## Skip the ceremony

- Trivial task (typo, one-line fix, "commit", "resume"): do it, add one line "skipped the ceremony".
- UI changes on a running dev stack: "live first". Edit the component or tokens directly on the
  branch, Vite reloads, the user validates on screen. No ASCII mockup when the live page can be
  the mockup. Logic, tests and docs come only after the look is validated, in one agent pass.
- Skip words in the request: `go`, `gogo`, `ok go`, `do it`, `just <verb>`. Execute directly.
  Step-by-step still applies when the execution has more than one step.
- When in doubt whether a task is trivial, it is not.

## Mid-work rules

- A step that invalidates the design: STOP, back to design, no improvisation.
- A question that comes up mid-work: answer it yourself if you can, else surface it once at the end.
- Improvements spotted on the way are listed at the end as "Separately: ...", never done silently.
- Multi-page or multi-item walkthroughs: ask which item next, never pick autonomously.
- Run output goes to a text file in `/tmp`: see "Run output" below.

## Run output: always a text file in `/tmp` (mandatory)

Set by the user on 2026-12-29, for every project: "always output runs in a /tmp in a txt file so
it can easily be parsed (if ansible commands, or if any command provided, always | tee it to a
/tmp text file)".

1. **Which commands.** Every command written in a message for the user to run, and every long run
   of the session itself: test suites, pushes with hooks, builds, installs, deploy checks,
   ansible. Short reads (`git status`, `ls`, a one-line query) stay as they are.
2. **Form.** The command ends with `2>&1 | tee /tmp/<project>-<tool>-<step>.txt`. One file per
   run; a repeated step is numbered (`check`, `apply1`, `apply2`). Example:
   `/tmp/astrohub-ansible-apply1.txt`, `/tmp/baf-pest-push.txt`. The session's own background
   runs may redirect (`> file 2>&1`) to the same kind of name.
3. **Plain text.** Colours are switched off where the tool allows it (`ANSIBLE_NOCOLOR=1`,
   `NO_COLOR=1`, a `--no-ansi` or `--color=never` flag), so the file parses without cleaning.
4. **Under `set -o pipefail`** when the exit status matters, so `tee` does not hide a failure.
5. **After the run the session reads the file itself** and reports recap, failures and `changed`
   tasks. The user pastes nothing; a pasted recap is asked only when the file cannot be read.
6. **Never tee a command that prints secrets** (decrypting an env file, showing a token): that
   output goes to no file.
