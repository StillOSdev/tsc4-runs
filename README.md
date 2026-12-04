# tsc4-runs

The two readers behind our comments in
[x402-foundation/tsc#4](https://github.com/x402-foundation/tsc/issues/4),
published so the figures in those comments can be replayed by anyone.

Node 20 or later. No dependencies. Both read; neither sends anything.

## acceptance-record-cold-check.cjs

An independent checker for the `acceptance-record-cold` profile of
[babyblueviper1/preaction-governance-conformance](https://github.com/babyblueviper1/preaction-governance-conformance),
written in Node when the four implementations in that table were all Python.

This file is byte-identical to the one the 2026-10-13 comment was run from:

    sha256  60d997c5645b81dab75b1ac3f0946127a6ca50100cf569aebe796396ffd51a66

Replaying the figures of that comment:

    git clone https://github.com/babyblueviper1/preaction-governance-conformance pgc
    git -C pgc checkout 536681b -- examples/acceptance-record-cold/vectors.json
    node acceptance-record-cold-check.cjs pgc/examples/acceptance-record-cold/vectors.json
    node acceptance-record-cold-check.cjs pgc/examples/acceptance-record-cold/vectors.json --always-accept
    node acceptance-record-cold-check.cjs pgc/examples/acceptance-record-cold/vectors.json --mutants

    corpus 536681b, 46 vectors    46/46 agree
    corpus 9f97c49, 47 vectors    47/47 agree
    always-accept control         4/46
    mutation battery              10 of 11 killed, trim_party survives

`9f97c49` is the merge of the vector that separates `trim_party`, which is why
both figures appear in that comment.

The checker's own independence statement is in its header, including what was
not opened.

## run-index-cold-check.cjs

A second reading of the row rule published by
[holistis/x402-run-index](https://github.com/holistis/x402-run-index), written
from that repository's README only. Method, result and its own first defect are
in [RUN-INDEX-COLD-READ.md](RUN-INDEX-COLD-READ.md).

    sha256  318d1d3e16119095afe6963bb040c6a965626ec97a18bfa3c0ebd45e10172044

## Why this repository exists

Our comments in that issue cited a private repository as the place to replay
them, from 2026-10-13 onward. A reader could not open it, so the figures rested
on our word in the one thread where that is the thing being avoided. These are
the files the claims actually need. The rest of that repository stays private.
