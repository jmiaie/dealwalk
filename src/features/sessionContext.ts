import { createContext } from "react";
import type { PromptSettings } from "../domain/types.ts";

export interface ReadySession {
  mode: "local" | "firebase";
  uid: string;
  anonymous: boolean;
  email: string | null;
  prompts: PromptSettings;
  initError: string | null;
  revision: number;
}

export type SessionState =
  | { status: "loading" }
  | { status: "signed-out"; error: string | null }
  | { status: "ready"; session: ReadySession };

export interface SessionActions {
  signInGuest: () => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearLocal: () => void;
}

export interface SessionValue {
  state: SessionState;
  actions: SessionActions;
}

export const SessionContext = createContext<SessionValue | null>(null);
