# Speed: checks run once, one heavy run at a time (MANDATORY)

Set by the user on 2026-12-29, for every project, after a night where two small pull requests
cost about two hours of machine time and the laptop slept through the rest: "why so long? we need
to improve this big time, this is not good at all". Measured that night: the same full suite ran
three to four times per pull request (agent, each commit hook, push hook), four heavy runs were
stacked on one machine (a suite of 8 minutes took 20), and an audit after the commit forced one
more commit each time.

These rules win over any habit of "running it once more to be sure".

## Checks

1. **The full suites run ONCE per pull request, at the final push.** While working, the main
   session or an agent runs only the tests of the files it touched. No full suite in a brief,
   no second full run to quote in a report: the push output is the proof.
2. **Commits during the work skip the heavy checks** (`SKIP_CHECKS=1` or the repo's own switch).
   Secrets, format and lint stay. A repo whose hooks have no such switch gets one: propose it to
   the user before the next long job, do not work around the hook (`--no-verify` stays forbidden).
3. **The audit comes before the push, never after.** It reads the working tree or the local
   commits; its fixes go into the same commit or one fix commit, then ONE push. Push, audit,
   push again is a failure of this rule.
4. **A file imported almost everywhere** (design tokens, a root config, a shared util) is not
   touched for a comment or a rename: that waits for a change that needs the file anyway.

## Machine

5. **One heavy run at a time.** Full suites, pushes with hooks, builds and installs are queued,
   never stacked. Two agents may work at once, only one of them inside a full run.
6. **A long unattended run keeps the machine awake**: start
   `systemd-inhibit --what=idle --who="Claude Code run" --why="<what runs>" sleep infinity` in the
   background at the start, stop that same task at the end. It blocks idle sleep only; a manual
   suspend or a closed lid still suspends, so say so when the user leaves.

## Shape of the work

7. **Small jobs share one branch, one push, one pull request.** Separate pull requests only when
   the jobs must be revertible apart (dependency updates, migrations, hooks).
8. **Agent briefs ask for the least proof that settles the claim.** One targeted check per
   acceptance item. Exhaustive comparisons only where a wrong result would reach money, rights or
   production data.

## Watch the cost

9. **A suite over 5 minutes is a finding.** Measure the slowest files and the worker settings,
   propose the fix, do not live with it.
10. **Every report of a run over 30 minutes ends with its cost**: wall time, number of full suite
    runs, number of pushes. More than one full run per pull request is explained in that line.

## Agents and audits

Added on 2026-12-29, same day, after the owner asked three times "why so long": the build had
become fast (25 minutes, no full run) and the audits had not (two of them ran 50 minutes, each
followed by two fix rounds). Measured after the switch: a job of the same size went from 2 h 50
to 55 minutes, brief to merge.

11. **An agent builds with light commits and the tests of the files it touches.** Zero full runs
    before the push. Its brief names the tests that settle each claim; a brief that cannot is not
    ready to send.
12. **An audit has a time limit of 15 minutes and a fixed list of checks, both written in its
    brief.** Longer only where a wrong result would reach money, rights or production data, and
    then the brief says how long.
13. **One fix round per audit.** Its fixes go in one commit, then the push. A second audit pass
    only when the first found a HIGH.
14. **A branch that changes only tests and docs gets a short audit**: is the logic of every
    deleted or changed test still covered, nothing more.
15. **A push is made from the checkout of the pushed branch, one branch per push**, where the
    repo's hook checks the files on disk.
16. **A design that rests on one measurement is measured a second way before it is shown**
    (another order, another input). A list of "the files that fail" taken from one run was wrong.
