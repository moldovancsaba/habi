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
  const [capabilities, setCapabilities] = useState<Set<string>>(new Set());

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
      if (body.conductorActive) {
        const capabilityResponse = await fetch(
          "/api/v1/conductor/capabilities",
          {
            cache: "no-store",
            credentials: "same-origin",
            signal: AbortSignal.timeout(10000),
          },
        );
        if (capabilityResponse.ok) {
          const registry = await capabilityResponse.json().catch(() => null);
          setCapabilities(
            new Set(
              Array.isArray(registry?.items)
                ? registry.items
                    .filter(
                      (item: { role?: string; enabled?: boolean }) =>
                        item.role === "conductor" && item.enabled === true,
                    )
                    .map(
                      (item: { functionId?: string }) =>
                        "conductor." + item.functionId,
                    )
                : [],
            ),
          );
        } else {
          setCapabilities(new Set());
        }
        setAccess("conductor");
      } else if (body.adminPermission === "superadmin") setAccess("superadmin");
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
          ...(capabilities.has("conductor.kidex_surveys") ||
          capabilities.has("conductor.kidex_assessments")
            ? [
                {
                  id: "kidex-surveys",
                  label: "KIDEX kérdőívek és felmérések",
                  href: "/kidex",
                },
              ]
            : []),
          ...(capabilities.has("conductor.culture_pulse")
            ? [
                {
                  id: "kidex-culture-pulse",
                  label: "KIDEX kultúrafelmérés",
                  href: "/kidex?view=culture",
                },
              ]
            : []),
          {
            id: "kidex-capabilities",
            label: "KIDEX funkciók kezelése",
            href: "/kidex?view=capabilities",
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
