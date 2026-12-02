const policyVersions = Object.freeze({
  "habi-controller-v1-draft": Object.freeze({
    kind: "controller",
    version: "0.1",
    status: "draft",
    sha256: "e819bda3e855a9b116c017261a0128c2daa5a18445e7d3c8a1ed8e914f8b37ac",
    document: "docs/policies/2026-10-26-controller-policy-draft.md",
    approval: null,
  }),
  "habi-retention-v1-draft": Object.freeze({
    kind: "retention",
    version: "0.1",
    status: "draft",
    sha256: "4eedf283194c02c18e648013c7bac3ccaae5ca878201503eca4a8b4b253f5987",
    document: "docs/policies/2026-10-26-retention-policy-draft.md",
    approval: null,
  }),
  "kidex-culture-pulse-v1": Object.freeze({
    kind: "culture-instrument",
    version: "1.0",
    status: "pending",
    sha256: null,
    document: "docs/policies/kidex-culture-pulse-governance.md",
    approval: null,
  }),
});

export function resolvePolicyReference(kind, id) {
  const entry = typeof id === "string" ? policyVersions[id] : undefined;
  if (!id || !entry || entry.kind !== kind) {
    return Object.freeze({ id: id ?? null, kind, status: "missing" });
  }
  return Object.freeze({
    id,
    kind: entry.kind,
    version: entry.version,
    status: entry.status,
    sha256: entry.sha256,
    document: entry.document,
    approval: entry.approval,
  });
}

export function evaluatePolicyReferences({
  controllerPolicyId,
  retentionPolicyId,
}) {
  const controller = resolvePolicyReference("controller", controllerPolicyId);
  const retention = resolvePolicyReference("retention", retentionPolicyId);
  const blockers = [];
  if (
    controller.status !== "approved" ||
    !controller.approval?.approver ||
    !controller.approval?.approvedAt ||
    !controller.approval?.effectiveFrom ||
    !controller.approval?.scope
  )
    blockers.push("controller_policy_not_approved");
  if (
    retention.status !== "approved" ||
    !retention.approval?.approver ||
    !retention.approval?.approvedAt ||
    !retention.approval?.effectiveFrom ||
    !retention.approval?.scope
  )
    blockers.push("retention_policy_not_approved");
  return Object.freeze({
    controller,
    retention,
    activationReady: blockers.length === 0,
    blockers: Object.freeze(blockers),
  });
}
