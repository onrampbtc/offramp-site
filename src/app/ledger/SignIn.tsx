"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

/*
  The ledger's front door. Three ways in, all through Supabase Auth:
    1. a sign-in link by email (always on)
    2. a 6-digit code typed from the same email   NEXT_PUBLIC_EMAIL_CODE=1
    3. Continue with Google                       NEXT_PUBLIC_GOOGLE_LOGIN=1
  2 and 3 stay off until their dashboard steps are done: docs/LOGIN-SETUP.md.
*/

const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";
const CODE = process.env.NEXT_PUBLIC_EMAIL_CODE === "1";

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

  const google = useCallback(async () => {
    if (!supabase) return setErr("Sign-in isn't set up in this environment yet.");
    setWorking("google");
    setErr(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: returnTo() },
    });
    if (error) {
      setErr("Google sign-in isn't available right now. Use the email link instead.");
      setWorking("");
    }
  }, [supabase]);

  if (sent) {
    return (
      <div className="lg-card">
        <p className="lg-k">Check your email</p>
        <h2 className="lg-h2">{CODE ? "We sent a link and a 6-digit code" : "Your sign-in link is on its way"}</h2>
        <p className="lg-p">
          It went to <b style={{ color: "var(--ink)", overflowWrap: "anywhere" }}>{address}</b>.{" "}
          {CODE
            ? "Open the link on this device, or type the code here."
            : "Open it on this device and your ledger appears here. There is no password."}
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
    <div className="lg-card">
      <h2 className="lg-h2">Open your ledger</h2>
      <p className="lg-p">
        One email, no password. Pieces you saved from an estimate are waiting under the same address.
      </p>

      {GOOGLE && (
        <>
          <button className="lg-go alt wide" type="button" disabled={off} onClick={() => void google()}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
              <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
            </svg>
            {working === "google" ? "Opening Google" : "Continue with Google"}
          </button>
          <div className="lg-or">or</div>
        </>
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
    </div>
  );
}
