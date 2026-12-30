"use client";

import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 3000);
  };
  return (
    <div>
      <pre className="overflow-x-auto rounded-xl border border-line bg-raise p-5 font-body text-sm leading-relaxed text-ink-2">
        {code}
      </pre>
      <button type="button" onClick={copy} className="btn btn-primary mt-4">
        Copy the code
      </button>
      <span role="status" className="ml-3 font-body text-sm text-ink-2">
        {state === "copied" && "Copied."}
        {state === "failed" && "Your browser blocked it. Select the code and copy it by hand."}
      </span>
    </div>
  );
}
