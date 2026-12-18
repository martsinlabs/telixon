# Security Policy

This document describes the private channel for reporting vulnerabilities in Telixon.

## Reporting a vulnerability

Use the GitHub Security Advisory form:
[github.com/martsinlabs/telixon/security/advisories/new](https://github.com/martsinlabs/telixon/security/advisories/new).
Alternatively, email `support@telixon.dev`. The Advisory form is preferred because it keeps the
report trackable inside GitHub.

Do not file a public issue. Do not post details on social media or blogs before a fix is released.

## Scope

**In scope:**

- Vulnerabilities in `@telixon/core` and `@telixon/engine` (parsing, validation, formatting, region
  data)
- Vulnerabilities in the input handling of `@telixon/web-sdk`, `@telixon/angular`, and
  `@telixon/web-components`
- ReDoS or CPU exhaustion via crafted phone-number input
- Prototype pollution via the public API
- Supply-chain attacks on published `@telixon/*` artifacts

**Out of scope:**

- Vulnerabilities in third-party dependencies. Report those to the dependency upstream.
- Issues in downstream applications using Telixon. They are the application's responsibility.
- Theoretical attacks without a reproducible proof of concept.
- Denial of service via legitimate but expensive input.

## Supported versions

| Version                                         | Supported |
| ----------------------------------------------- | --------- |
| The latest release of each package              | Yes       |
| The latest pre-release under the npm tag `next` | Yes       |
| Earlier releases                                | No        |

Security fixes land in the latest release of each package and in a new pre-release where a line
ships under `next`.

## Response timeline

| Step                           | Within                                                   |
| ------------------------------ | -------------------------------------------------------- |
| Acknowledgment                 | 5 business days of report receipt                        |
| Initial assessment and triage  | 14 days                                                  |
| Fix and coordinated disclosure | case by case, with an embargo typically of 30 to 90 days |

## Disclosure process

1. You submit a private report through the GitHub Security Advisory form.
2. The maintainer acknowledges within 5 business days.
3. You and the maintainer agree on the impact assessment and embargo timeline.
4. The maintainer prepares a patch and releases it in a new version.
5. The maintainer publishes a public advisory, with a CVE identifier if appropriate and credit to
   the reporter.

## Acknowledgment

Reporters who follow this policy in good faith are credited by name in the public advisory, unless
they prefer to remain anonymous.

## Safe harbor

Telixon will not pursue legal action against or report researchers who:

- act in good faith,
- limit testing to their own copy or a controlled environment,
- avoid impacting other users of Telixon-based applications,
- privately disclose findings through this channel before any public disclosure,
- allow reasonable time for a fix before disclosing.

This policy follows the principles of [disclose.io](https://disclose.io/).
