import { useCallback, useRef, useState } from "react";
import { readMemory, writeMemory } from "@/components/navigation/pageMemory";

export default function useRememberedView(key, initialValue) {
  const storageKey = `browc-view:${key}`;
  const [value, setValue] = useState(() => {
    const saved = readMemory("sessionStorage", storageKey);
    return saved == null ? initialValue : saved;
  });
  const current = useRef(value);
  const update = useCallback(next => {
    const resolved = typeof next === "function" ? next(current.current) : next;
    current.current = resolved;
    writeMemory("sessionStorage", storageKey, resolved);
    setValue(resolved);
  }, [storageKey]);
  return [value, update];
}