import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { clearLocalWalks } from "../data/localRepository.ts";
import { DEFAULT_PROMPT_SETTINGS } from "../domain/prompts.ts";
import type { PromptSettings } from "../domain/types.ts";
import { errorMessage } from "../domain/errors.ts";
import { firebaseApp, firebaseInitError } from "../firebase/app.ts";
import { signInAsGuest, signOutDeal, watchAuth } from "../firebase/auth.ts";
import { loadPromptSettings } from "../firebase/remoteConfig.ts";
import { SessionContext, type SessionActions, type SessionState } from "./sessionContext.ts";

export function SessionProvider({ children }: { children: ReactNode }) {
  const configured = Boolean(firebaseApp);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!configured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<PromptSettings>(DEFAULT_PROMPT_SETTINGS);
  const [revision, setRevision] = useState(0);
  const [holdGuest, setHoldGuest] = useState(false);
  const guestStarted = useRef(false);

  useEffect(() => {
    if (!configured) {
      return;
    }
    return watchAuth((next) => {
      setUser(next);
      setAuthReady(true);
    });
  }, [configured]);

  useEffect(() => {
    if (!configured || !authReady || user || holdGuest || guestStarted.current) {
      return;
    }
    guestStarted.current = true;
    void signInAsGuest().catch((error: unknown) => {
      guestStarted.current = false;
      setAuthError(errorMessage(error));
    });
  }, [configured, authReady, user, holdGuest]);

  useEffect(() => {
    if (!configured) {
      return;
    }
    let cancelled = false;
    void loadPromptSettings().then((next) => {
      if (!cancelled) {
        setPrompts(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [configured]);

  const actions = useMemo<SessionActions>(
    () => ({
      async signInGuest() {
        setAuthError(null);
        setHoldGuest(false);
        guestStarted.current = true;
        try {
          await signInAsGuest();
        } catch (error) {
          guestStarted.current = false;
          setAuthError(errorMessage(error));
        }
      },
      async signOut() {
        setAuthError(null);
        setHoldGuest(true);
        guestStarted.current = false;
        try {
          await signOutDeal();
        } catch (error) {
          setAuthError(errorMessage(error));
        }
      },
      clearLocal() {
        clearLocalWalks();
        setRevision((value) => value + 1);
      },
    }),
    [],
  );

  const state: SessionState = !authReady || (configured && !user && !holdGuest && !authError)
    ? { status: "loading" }
    : configured && !user
      ? { status: "signed-out", error: authError }
      : {
          status: "ready",
          session: {
            mode: configured ? "firebase" : "local",
            uid: user?.uid ?? "local",
            anonymous: user?.isAnonymous ?? true,
            email: user?.email ?? null,
            prompts,
            initError: firebaseInitError,
            revision,
          },
        };

  return <SessionContext.Provider value={{ state, actions }}>{children}</SessionContext.Provider>;
}
