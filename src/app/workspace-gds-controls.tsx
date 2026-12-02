"use client";

import { Select, SemanticButton } from "@sovereignsquad/gds/client";

type WorkspaceRole = "player" | "parent" | "coach";

export type WorkspaceMembershipOption = {
  id: string;
  role: WorkspaceRole;
  playerDisplayName: string | null;
};

export function WorkspaceRoleSwitcher({
  memberships,
  activeMembershipId,
  disabled,
  onChange,
}: {
  memberships: WorkspaceMembershipOption[];
  activeMembershipId: string | null;
  disabled: boolean;
  onChange: (membershipId: string) => void;
}) {
  if (memberships.length < 2) return null;

  return (
    <Select
      aria-label="Szerepkör és játékos váltása"
      data={memberships.map((membership) => ({
        value: membership.id,
        label: `${roleLabel(membership.role)}${membership.playerDisplayName ? ` · ${membership.playerDisplayName}` : ""}`,
      }))}
      value={activeMembershipId}
      onChange={(membershipId) => {
        if (membershipId) onChange(membershipId);
      }}
      disabled={disabled}
    />
  );
}

export function WorkspaceLogoutButton({
  onLogout,
}: {
  onLogout: () => Promise<void>;
}) {
  return <SemanticButton action="logout" label="Kilépés" onAction={onLogout} />;
}

function roleLabel(role: WorkspaceRole) {
  return role === "player" ? "Játékos" : role === "parent" ? "Szülő" : "Edző";
}
