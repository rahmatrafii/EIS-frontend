import { useRef } from "react";

export function useCreationRequest() {
  const pending = useRef(new Map<string, string>());

  return function beginCreation(payload: object, action = "create") {
    const key = JSON.stringify([action, payload]);
    const requestId = pending.current.get(key) ?? crypto.randomUUID();
    pending.current.set(key, requestId);
    return { requestId, complete: () => pending.current.delete(key) };
  };
}
