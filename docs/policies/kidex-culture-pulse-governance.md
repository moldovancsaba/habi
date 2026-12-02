# KIDEX Culture Pulse governance record (draft)

Status: **draft / not approved**. This document describes the intended data contract for the compatible KIDEX Culture Pulse implementation. It is not a controller/processor agreement, consent notice, instrument license, clinical assessment, or authorization to activate the capability.

## Proposed instrument

The legacy KIDEX Culture Pulse dimensions are trust, belonging, enjoyment, voice, safety, adult behavior, communication, and pressure. Each role-specific prompt uses a five-point agreement scale. Pressure is reverse-scored. The aggregate index is the arithmetic mean of the eight dimension means. These prompts and scoring must be reviewed against the original KIDEX instrument, population, permitted use, rights, and consent artifacts before approval.

## Intended data flow

1. An active KIDEX Conductor creates a system-wide launch after the owner has enabled `conductor.culture_pulse` and all policy and instrument approval references are ready.
2. The system issues random one-use links. The token exists in a URL fragment and is submitted to the API in a JSON body; the API does not put it in a path or query string.
3. The respondent answers eight questions. The service stores only one aggregate count, eight sums, and a keyed digest used to make an identical network retry idempotent. It stores no respondent identity, child identifier, IP address, or answer document.
4. The Conductor view suppresses the response count, dimensions, and index until the owner-approved minimum threshold is met. No subgroup, individual-response, or drill-down API exists.

## Unresolved approval record

Before activation, the owner must identify the controller and processor, purpose, population, lawful basis/consent process, retention duration, deletion method, approver, approval date, effective scope, original instrument rights, population suitability, and scoring parity. The Atlas backup/restore and erasure policy must cover aggregate and token collections. The SSO/system operator must approve token distribution and support handling.

Until those records are approved and registered, the code intentionally returns a policy or instrument approval error and the capability remains disabled. No retention period or lawful basis is inferred by this draft.
