"use client";

import {
  ConfirmDialog,
  Select,
  SemanticButton,
} from "@sovereignsquad/gds/client";

export type WorkspaceRole = "player" | "parent" | "coach";

export type WorkspaceMembershipOption = {
  id: string;
  role: WorkspaceRole;
  playerDisplayName: string | null;
};

export type WorkspaceChoiceOption = { value: string; label: string };

export function WorkspaceChoiceSelect({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: WorkspaceChoiceOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select
      id={id}
      aria-label={label}
      data={options}
      value={value}
      onChange={(next) => {
        if (next !== null) onChange(next);
      }}
    />
  );
}

export function WorkspacePlayerSwitchConfirmation({
  opened,
  playerName,
  draftLabels,
  onClose,
  onConfirm,
}: {
  opened: boolean;
  playerName: string;
  draftLabels: string[];
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmDialog
      opened={opened}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Elveted a nem mentett tartalmat?"
      confirmAction="delete"
      cancelAction="cancel"
      isDanger
      confirmLabel="Elvetés és játékosváltás"
      cancelLabel="Vissza a munkához"
    >
      A következő nem mentett tartalmak elvesznek: {draftLabels.join(", ")}.
      Ezután a kiválasztott játékos munkaterülete nyílik meg: {playerName}.
    </ConfirmDialog>
  );
}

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

export function WorkspaceRequestedRoleSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: WorkspaceRole;
  onChange: (role: WorkspaceRole) => void;
}) {
  return (
    <Select
      id={id}
      aria-label="Kért szerepkör"
      data={[
        { value: "player", label: "Játékos – saját sportolói napló" },
        { value: "parent", label: "Szülő – kapcsolódó játékos támogatása" },
        { value: "coach", label: "Edző – játékosok támogatása" },
      ]}
      value={value}
      onChange={(role) => {
        if (role === "player" || role === "parent" || role === "coach") {
          onChange(role);
        }
      }}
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
