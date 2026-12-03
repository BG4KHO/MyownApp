import { useCallback, useEffect, useRef, useState } from "react";
import type { SaveState } from "../components/SaveStatus";

interface UseAutoSaveOptions<T> {
  value: T;
  onSave: (value: T) => Promise<void>;
  enabled?: boolean;
  delay?: number;
}

export function useAutoSave<T>({
  value,
  onSave,
  enabled = true,
  delay = 500,
}: UseAutoSaveOptions<T>) {
  const [state, setState] = useState<SaveState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestValue = useRef(value);
  const saveRef = useRef(onSave);
  const skipInitial = useRef(true);

  useEffect(() => {
    latestValue.current = value;
    saveRef.current = onSave;
  }, [onSave, value]);

  const runSave = useCallback(async (nextValue: T) => {
    setState("saving");
    try {
      await saveRef.current(nextValue);
      setState("saved");
    } catch {
      setState("error");
    }
  }, []);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    await runSave(latestValue.current);
  }, [runSave]);

  useEffect(() => {
    if (!enabled) return;
    if (skipInitial.current) {
      skipInitial.current = false;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void runSave(value);
    }, delay);
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [delay, enabled, runSave, value]);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        void runSave(latestValue.current);
      }
    },
    [runSave],
  );

  return { state, flush };
}
