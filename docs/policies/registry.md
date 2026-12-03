# Policy registry and activation gate

**Status (Production v0.2.54):** the policy registry and activation gate are deployed. Both registered controller/retention references remain drafts with `approval: null`, so new tenant activation fails closed. Existing tenant policy references are read and preserved; the v0.2.53 Admin update did not rebind the current tenant. Conductor survey authoring and coach assignment are enabled separately and do not approve or alter these policies.

## Runtime contract

`src/lib/policies/registry.mjs` is an immutable allowlist keyed by policy ID. Each entry binds a policy kind, version, status, SHA-256 and source document. The admin bootstrap resolves both controller and retention references from this registry and rejects creation of a new tenant unless both entries are approved. Unknown IDs, wrong policy kinds and draft entries fail closed. Existing tenant references are read and never replaced by bootstrap.

The public readiness response contains each reference's ID, version, status, hash and source path, plus `activationReady` and stable blocker codes. It does not expose approval identity details. `POLICY_CONFIGURATION_REQUIRED` returns HTTP 409 and makes no tenant write. The GDS admin state explains the blocker and the GDS confirmation dialog describes the idempotent operation before submission.

## Current entries

| Policy ID | Kind | Version | Status | SHA-256 | Document |
| --- | --- | --- | --- | --- | --- |
| `habi-controller-v1-draft` | controller | 0.1 | draft | `e819bda3e855a9b116c017261a0128c2daa5a18445e7d3c8a1ed8e914f8b37ac` | [controller draft](2026-10-26-controller-policy-draft.md) |
| `habi-retention-v1-draft` | retention | 0.1 | draft | `4eedf283194c02c18e648013c7bac3ccaae5ca878201503eca4a8b4b253f5987` | [retention draft](2026-10-26-retention-policy-draft.md) |

## Approval and recovery

An owner/legal decision must first identify the responsible controller model and approve the retention, child-data, consent, deletion, backup and supplier terms described in the draft documents. An approved policy must be published as a new immutable document/ID and registry entry with the final version and content hash. Never edit an already-referenced policy in place or mark a draft approved to bypass the decision. A future approval record should retain approver authority, timestamp, effective scope and revocation history in the protected audit trail.

After the owner supplies the approved artifacts and decisions, update the registry and bootstrap configuration in one source change, release through the exact-SHA process, then have the authorized Superadmin run the idempotent bootstrap. For an existing tenant, policy-reference activation requires an explicit revision-checked operation and audit receipt; bootstrap itself never changes those references. If the registry is missing or malformed, keep activation blocked and restore the last known source revision. Do not retry around a 409 policy blocker; retry only transient dependency failures.

The current deployment remains governed by its existing stored policy references. This source gate does not retroactively assert approval or compliance and does not change existing records.
