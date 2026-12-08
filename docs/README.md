# Documentation

Reference documents for Perplex. Start with the [project README](../README.md) for the overview, the
architecture diagram and the commands.

Many of these were written while a feature was being built, so some open with an internal task code
(for example "T05") or a dated status line. Where a document and the code disagree, the code is right.

## Design and decisions

| Document | What it covers |
| --- | --- |
| [system-design.md](system-design.md) | The original design from October 2026. Hosting has since moved to Cloudflare |
| [ADR 0001](decisions/0001-guarded-query-pipeline.md) | Why answers pass through an approval step |
| [ADR 0002](decisions/0002-identity-and-monetization.md) | Database sessions and verified credits |
| [boundary-contracts.md](boundary-contracts.md) | Request, evidence and progress schemas, and fixed public errors |
| [../CAPABILITY-MAP.md](../CAPABILITY-MAP.md) | Modules and what each depends on |

## The answer pipeline

| Document | What it covers |
| --- | --- |
| [run-admission.md](run-admission.md) | Atomic admission, idempotent retries and budget reservations |
| [input-safety.md](input-safety.md) | The input check and how an accepted question is saved |
| [query-planning.md](query-planning.md) | Planning, clarifying questions and how evidence is interpreted |
| [retrieval.md](retrieval.md) | Search, extraction, ranking and evidence limits |
| [guarded-answers.md](guarded-answers.md) | Private drafting, citation checks, approval and settlement |
| [public-search.md](public-search.md) | The `/api/chat` HTTP contract, progress stages and recovery |
| [run-recovery.md](run-recovery.md) | Cancellation, stale runs and usage reconciliation |
| [distributed-controls.md](distributed-controls.md) | Shared rate limits and per-stage provider deadlines |
| [answer-reveal.md](answer-reveal.md) | How the browser reveals an approved answer |
| [feedback.md](feedback.md) | Helpful or unhelpful feedback on an answer |

## Safety

| Document | What it covers |
| --- | --- |
| [safety-policy.md](safety-policy.md) | The content and release policy |
| [local-safety.md](local-safety.md) | The local boundary checks that replaced the separate classifier |

## Features

| Document | What it covers |
| --- | --- |
| [documents.md](documents.md) | Questions about uploaded PDFs: limits, retrieval and page citations |
| [memory.md](memory.md) | Long-term memory: what is saved, when it is skipped, privacy controls |
| [memory-spec.md](memory-spec.md) | The memory design and its reasons |
| [deep-research.md](deep-research.md) | Deep Research version 1: the bounded research job |
| [deep-research-consensus.md](deep-research-consensus.md) | Deep Research version 2: evidence-led self-consistency |
| [durable-jobs.md](durable-jobs.md) | The job queue behind Deep Research, and Pro billing |

## Accounts, privacy and billing

| Document | What it covers |
| --- | --- |
| [authentication.md](authentication.md) | Google sign-in and the session lifecycle |
| [private-conversations.md](private-conversations.md) | Ownership rules for conversations and history |
| [privacy-controls.md](privacy-controls.md) | Exporting and deleting a conversation |
| [guest-access-and-credits.md](guest-access-and-credits.md) | Guest sessions and free credits |
| [daily-answer-allowance.md](daily-answer-allowance.md) | The daily allowance of Chat and Web answers |
| [billing-and-entitlements.md](billing-and-entitlements.md) | Payments, model access and pricing |
| [reviewer-access.md](reviewer-access.md) | The temporary sign-in for a payment reviewer |
| [ux/pro-model-picker.md](ux/pro-model-picker.md) | Interaction decisions for the plan pill and model picker |

## Operations and hosting

| Document | What it covers |
| --- | --- |
| [operations.md](operations.md) | Signals, operator queries, database idle rules, budget renewal |
| [operations.sql](operations.sql) | The read-only operator queries (also read by the telemetry tests) |
| [cloudflare-compatibility.md](cloudflare-compatibility.md) | Running on Workers: runtime decisions and the proof |
| [cloudflare-cpu.md](cloudflare-cpu.md) | CPU measurements on Workers and the changes kept |
| [job-worker.env.example](job-worker.env.example) | Variable template for the local job worker |

## Archive

[archive/](archive/) holds process logs: release checklists, review-fix notes, dated verification
records and launch checkpoints, including the period when the app was hosted on Vercel.
[archive/tasks/](archive/tasks/) holds the old implementation plans and backlogs. They are kept as
written for history. Links in them were updated when they moved, but paths written as plain text may
still name old locations.
