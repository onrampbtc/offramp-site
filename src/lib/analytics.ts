import posthog from "posthog-js";

/*
  PostHog for Offramp (its own project, 853584, US cloud; not Onramp's).
  The token below is PostHog's public, write-only project token: it is meant
  to ship in client code. Session recording is off until Michael turns it on,
  because the forms collect names, emails and addresses.
*/
const TOKEN = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "phc_nU5s7RS5fDhr3SuDFEXtxYR2BY6VhwnF6M3Zq8QodGod";
let started = false;

export function startAnalytics(): void {
  if (started || typeof window === "undefined") return;
  if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return; // keep dev traffic out
  started = true;
  posthog.init(TOKEN, {
    api_host: "https://us.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false, // sent by hand on each route change, see PostHogTracking
    capture_pageleave: true,
    disable_session_recording: true,
  });
}

/** Record one event. Never pass names, emails, phone numbers or note text. */
export function track(event: string, props: Record<string, string | number | boolean | null> = {}): void {
  startAnalytics(); // a component's first event can fire before the layout's tracker mounts
  if (!started) return;
  try {
    posthog.capture(event, props);
  } catch {
    /* analytics must never break the page */
  }
}

export function trackPageview(): void {
  track("$pageview", { $current_url: window.location.href });
}

/** Properties added to every later event from this page (for example which site the panel is on). */
export function setContext(props: Record<string, string | number | boolean>): void {
  startAnalytics();
  if (!started) return;
  try {
    posthog.register(props);
  } catch {
    /* ignore */
  }
}
