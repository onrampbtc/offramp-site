"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

/*
  The ledger's front door. Three ways in, all through Supabase Auth:
    1. Google        NEXT_PUBLIC_GOOGLE_CLIENT_ID=...apps.googleusercontent.com
       Google's own button, plus its one-tap prompt for people already signed
       in to Google. The person never leaves this page: Google hands the page
       an ID token and Supabase checks it (signInWithIdToken, with a nonce).
    2. a sign-in link by email (always on)
    3. a 6-digit code typed from the same email   NEXT_PUBLIC_EMAIL_CODE=1
  1 and 3 stay off until their dashboard steps are done: docs/LOGIN-SETUP.md.
  Once signed in, a browser stays signed in until the person signs out.
*/

const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";
const CODE = process.env.NEXT_PUBLIC_EMAIL_CODE === "1";

interface GoogleId {
  initialize: (o: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
}
const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

/** Google's sign-in script, loaded once and only on this page. */
let gsi: Promise<void> | null = null;
function loadGoogle(): Promise<void> {
  gsi ??= new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      gsi = null;
      fail(new Error("blocked"));
    };
    document.head.appendChild(s);
  });
  return gsi;
}

/** Google gets the hash, Supabase gets the original, so a stolen token can't be replayed here. */
async function makeNonce(): Promise<{ raw: string; hashed: string }> {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return { raw, hashed: Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("") };
}

/** Where sign-in returns to: /ledger, keeping the save the person came from. */
function returnTo(): string {
  const session = new URL(window.location.href).searchParams.get("session");
  return `${window.location.origin}/ledger${session ? `?session=${encodeURIComponent(session)}` : ""}`;
}

export function SignIn({ supabase }: { supabase: SupabaseClient | null }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [working, setWorking] = useState<"" | "link" | "code" | "google">("");
  const [err, setErr] = useState<string | null>(null);
  const slot = useRef<HTMLDivElement>(null);
  const [googleReady, setGoogleReady] = useState(false);

  // Prefill from the panel or /ask handoff (never carried in the URL).
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("ask-ledger-email");
      if (saved) setEmail(saved);
    } catch {
      /* private mode */
    }
  }, []);

  const address = email.trim().toLowerCase();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
  // Buttons stay live and full color; a press is checked when it happens.
  // They are held only while a request of their own is in flight.
  const off = working !== "";

  const sendLink = useCallback(async () => {
    if (!supabase) return setErr("Sign-in isn't set up in this environment yet.");
    if (!emailValid) return setErr("Enter your email address, like you@example.com.");
    setWorking("link");
    setErr(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: returnTo(), shouldCreateUser: true },
      });
      if (error) {
        setErr(
          /rate limit/i.test(error.message)
            ? "Sign-in emails are limited right now. Give it a few minutes and try again."
            : "That didn't send. Check the address and try again."
        );
      } else {
        setSent(true);
      }
    } finally {
      setWorking("");
    }
  }, [supabase, address, emailValid]);

  const verifyCode = useCallback(async () => {
    if (!supabase) return;
    setWorking("code");
    setErr(null);
    try {
      const { error } = await supabase.auth.verifyOtp({ email: address, token: code, type: "email" });
      // On success the session listener in LedgerClient opens the ledger.
      if (error) setErr("That code didn't match or has expired. Check the newest email, or send a new one.");
    } finally {
      setWorking("");
    }
  }, [supabase, address, code]);

  // Google's button and one-tap prompt. If the script is blocked, the page
  // simply shows the email way in.
  useEffect(() => {
    if (!GOOGLE_ID || !supabase || sent) return;
    let gone = false;
    void (async () => {
      try {
        const [{ raw, hashed }] = await Promise.all([makeNonce(), loadGoogle()]);
        const id = googleId();
        if (gone || !id || !slot.current) return;
        id.initialize({
          client_id: GOOGLE_ID,
          nonce: hashed,
          use_fedcm_for_prompt: true,
          itp_support: true,
          context: "signin",
          callback: async (r: { credential: string }) => {
            setWorking("google");
            setErr(null);
            const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: r.credential, nonce: raw });
            // On success the session listener in LedgerClient opens the ledger.
            if (error) setErr("Google sign-in didn't go through. Use the email link instead.");
            setWorking("");
          },
        });
        id.renderButton(slot.current, {
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          width: Math.min(400, Math.max(200, slot.current.clientWidth)),
        });
        setGoogleReady(true);
        id.prompt();
      } catch {
        /* blocked or offline: email still works */
      }
    })();
    return () => {
      gone = true;
      googleId()?.cancel();
    };
  }, [supabase, sent]);

  if (sent) {
    return (
      <div className="lg-card" id="sign-in">
        <p className="lg-k">Check your email</p>
        <h2 className="lg-h2">{CODE ? "We sent a link and a 6-digit code" : "Your sign-in link is on its way"}</h2>
        <p className="lg-p">
          It went to <b style={{ color: "var(--ink)", overflowWrap: "anywhere" }}>{address}</b>.{" "}
          {CODE
            ? "Open the link on this device, or type the code here."
            : "Open it and your ledger appears. You stay signed in on that device."}
        </p>
        {CODE && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (off) return;
              if (code.length !== 6) return setErr("Enter all six digits of the code.");
              void verifyCode();
            }}
          >
            <label className="lg-l">
              6-digit code
              <input
                className="lg-i code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </label>
            <button className="lg-go" type="submit" disabled={off}>
              {working === "code" ? "Checking" : "Open my ledger"}
            </button>
          </form>
        )}
        {err && <p className="lg-err" role="alert">{err}</p>}
        <p className="lg-s">Nothing after a few minutes? Check spam, then send it again.</p>
        <div className="lg-acts">
          <button className="lg-link" type="button" disabled={off} onClick={() => void sendLink()}>
            {working === "link" ? "Sending" : "Send it again"}
          </button>
          <button
            className="lg-link"
            type="button"
            onClick={() => {
              setSent(false);
              setCode("");
              setErr(null);
            }}
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="lg-card" id="sign-in">
      <h2 className="lg-h2">Sign in or start one</h2>
      <p className="lg-p">No password to set or remember. Pieces you saved from an estimate are waiting under the same email.</p>

      {GOOGLE_ID && (
        <div style={googleReady ? undefined : { height: 0, overflow: "hidden" }}>
          <div className="lg-g" ref={slot} />
          <div className="lg-or">{working === "google" ? "Signing you in" : "or"}</div>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!off) void sendLink();
        }}
      >
        <label className="lg-l">
          Email
          <input
            className="lg-i"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <button className="lg-go wide" type="submit" disabled={off}>
          {working === "link" ? "Sending" : CODE ? "Email me a link and a code" : "Email me a sign-in link"}
        </button>
      </form>
      {err && <p className="lg-err" role="alert">{err}</p>}
      <p className="lg-s">Private to you. We don&apos;t sell your information.</p>
    </div>
  );
}
