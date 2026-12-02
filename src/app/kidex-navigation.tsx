"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PublicNav,
  SemanticButton,
  StateBlock,
} from "@sovereignsquad/gds/client";

type Access =
  | "loading"
  | "conductor"
  | "superadmin"
  | "admin"
  | "other"
  | "unavailable";

export function KidexNavigation() {
  const [access, setAccess] = useState<Access>("loading");

  const load = useCallback(async () => {
    setAccess("loading");
    try {
      const response = await fetch("/api/kidex/access", {
        cache: "no-store",
        credentials: "same-origin",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error("ACCESS_STATUS_UNAVAILABLE");
      const body = await response.json().catch(() => null);
      if (typeof body?.conductorActive !== "boolean")
        throw new Error("ACCESS_STATUS_UNAVAILABLE");
      if (body.conductorActive) setAccess("conductor");
      else if (body.adminPermission === "superadmin") setAccess("superadmin");
      else if (body.adminPermission === "admin") setAccess("admin");
      else setAccess("other");
    } catch {
      setAccess("unavailable");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (access === "conductor")
    return (
      <PublicNav
        items={[
          {
            id: "kidex-surveys",
            label: "KIDEX kérdőívek és felmérések",
            href: "/kidex",
          },
        ]}
      />
    );

  if (access === "superadmin")
    return (
      <PublicNav
        items={[
          {
            id: "kidex-conductor-access",
            label: "KIDEX Conductor-hozzáférés kezelése",
            href: "/admin#kidex-conductor-account",
          },
        ]}
      />
    );

  if (access === "admin")
    return (
      <StateBlock
        variant="info"
        title="A KIDEX Conductor külön jogosultság"
        description="A Habi adminisztrátori szerep nem ad kérdőívszerkesztési hozzáférést. Kérj KIDEX Conductor-jogosultságot a Habi superadmintól."
      />
    );

  if (access === "unavailable")
    return (
      <StateBlock
        variant="error"
        title="A KIDEX-hozzáférés most nem ellenőrizhető"
        description="A kérdőívekhez való hozzáférés ellenőrzése nem sikerült. Próbáld újra; az állapotot a szerver ellenőrzi."
        action={
          <SemanticButton
            action="refresh"
            label="Állapot frissítése"
            onClick={() => void load()}
          />
        }
      />
    );

  return null;
}
