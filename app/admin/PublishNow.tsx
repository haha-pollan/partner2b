"use client";
import { useState, useTransition } from "react";

export default function PublishNow({ action }: { action: () => Promise<{ ok: boolean }> }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <div className="adm-publish">
      <button
        type="button"
        disabled={pending}
        onClick={(e) => {
          e.stopPropagation();
          setDone(false);
          start(async () => {
            const r = await action();
            setDone(r.ok);
          });
        }}
      >
        {pending ? "Publishing..." : "Publish changes now"}
      </button>
      <span>{done ? "Done. New programs and articles are live." : "Use after adding programs or articles in Supabase."}</span>
    </div>
  );
}
