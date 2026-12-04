# A second reading of the x402-run-index row rule

[holistis/x402-run-index](https://github.com/holistis/x402-run-index) indexes the
conformance-suite runs posted in [x402-foundation/tsc#4](https://github.com/x402-foundation/tsc/issues/4).
At v1 it holds 90 rows from 9 runners, and its own checks are green: 71 of 71
tests, `verify.mjs` offline 0 problems, `verify.mjs --online` 0 problems and 0
rows edited since the snapshot.

A green run says an implementation agrees with itself. Nine runners now depend
on one classifier of a four-clause rule, and there was no second one, so this is
it.

## What was read, and what was not

`run-index-cold-check.cjs` was written from `README.md` of that repository only:
"The rule" (parts 1-4) and "What a row holds" (figures, not_figures, pins).
Not opened: `scripts/lib.mjs`, `scripts/build.mjs`, `test/index.test.mjs`. The
plumbing half of `scripts/verify.mjs` - its API fetch and file loading - was read
before this was written and carries no part of the rule. Expectations were not
read back from `data/runs.json`: this reader classifies first, and the diff is
computed afterwards.

Parts 1, 3 and 4 are mechanical. Part 2 - whether the author ran the thing and
is reporting their own run - is a judgment made by reading, and this reader makes
none. So its output is an UPPER BOUND on the rows, never a verdict.

## Result

    comments read                   305
    part 3, a figure a/b or a of b  142
    part 4, a commit, tag, version  212
    form pass (parts 3 and 4)       128   upper bound; part 2 not checked

    index rows                       90
    considered                      211

    rows failing form here            0
    class C that passes form here    28   index says: not a run
    class B that passes form here     9   claimable either way
    form pass, not classified         1   posted after the snapshot

No row of the 90 fails the mechanical clauses under an independent reading. The
28 is the interesting number and it is not a defect: every one carries a part-2
reason, and reading them they are right - third-party summaries, a README that
records other people's figures, an audit, a proposal, and the replies to the
index itself that restate earlier figures.

So the load-bearing work in this index is the one clause no script can check.
The form clauses are reproducible by a second implementation; part 2 is a human
reading 305 comments, and it is where a future disagreement will come from.

## This reader's own first defect

It read `20,999 of 84,753` in comment 6771090510 as `999 of 84`, because
thousands separators were not part of the number. Caught against that comment
before any of this was published, fixed, and the figure now reads whole. A
reader that trusts its own regex on prose is the thing being guarded against.

## Reproducing it

    gh api repos/x402-foundation/tsc/issues/4/comments --paginate \
      -q '.[]|{id:.id,user:.user.login,created_at:.created_at,body:.body}' \
      | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{console.log(JSON.stringify(s.split("\n").filter(Boolean).map(JSON.parse)))})' > comments.json

    git clone https://github.com/holistis/x402-run-index xri
    node run-index-cold-check.cjs comments.json --diff xri/data/runs.json xri/data/considered.json

Comment counts move as the issue grows. The figures above are from 305 comments,
read 2026-12-04.
