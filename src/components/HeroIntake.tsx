"use client";

import { Icon } from "@/components/Icon";
import { PanelLink } from "@/components/PanelLink";
import { track } from "@/lib/analytics";

const STAMPS = ["10K", "14K", "18K", "22K", "24K"] as const;

/** The estimate starts here, with the one thing a person can read off the piece. */
export function HeroIntake() {
  const note = (stamp: string) => () => track("hero_stamp_click", { stamp });
  const small = "flex min-h-11 items-center text-[15px] text-white";
  const under = "border-b border-white/40 pb-0.5 hover:border-gilt hover:text-gilt";
  return (
    <div className="mt-6 max-w-[430px] lg:mt-8 lg:max-w-[480px]">
      <p id="stamp-q" className="text-[17px] font-semibold text-white">What does the stamp say?</p>
      <div role="group" aria-labelledby="stamp-q" className="mt-3 grid grid-cols-5 gap-2 lg:gap-2.5">
        {STAMPS.map((s) => (
          <PanelLink
            key={s}
            view="value"
            options={{ karat: s.toLowerCase() }}
            href={`/ask?karat=${s.toLowerCase()}`}
            onOpen={note(s)}
            className="flex min-h-[52px] items-center justify-center rounded-[2px] border border-white/45 text-[17px] font-semibold tabular-nums text-white transition-colors hover:border-gilt hover:bg-gilt hover:text-night lg:min-h-[58px] lg:text-lg"
          >
            {s}
          </PanelLink>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-4 lg:justify-start lg:gap-9">
        <PanelLink view="value" options={{ mark: "other" }} href="/ask?mark=other" onOpen={note("other")} className={small}>
          <span className={under}>Other marks</span>
        </PanelLink>
        <PanelLink view="value" options={{ mark: "plated" }} href="/ask?mark=plated" onOpen={note("plated")} className={small}>
          <span className={under}>GP or GF</span>
        </PanelLink>
        <PanelLink view="value" options={{ karat: "not-sure" }} href="/ask?karat=not-sure" onOpen={note("not-sure")} className={small}>
          <span className={under}>Not sure</span>
        </PanelLink>
      </div>
      <div className="mt-2.5 border-t border-white/20 pt-2 lg:mt-3 lg:flex lg:items-center lg:gap-4 lg:pt-3">
        <PanelLink view="value" options={{ photo: true }} href="/ask?photo=1" onOpen={note("photo")} className={`${small} gap-3 font-semibold`}>
          <Icon name="camera" className="text-gilt" />
          <span className={under}>Upload your photo</span>
        </PanelLink>
        <span className="block pl-8 text-[15px] text-white/70 lg:pl-0">AI reads the mark from a close-up.</span>
      </div>
    </div>
  );
}
