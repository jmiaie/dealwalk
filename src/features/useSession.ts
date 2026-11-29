import { useContext } from "react";
import { SessionContext, type SessionValue } from "./sessionContext.ts";

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("Session is missing.");
  }
  return value;
}
