"use client";

import { useState } from "react";
import Link from "next/link";
import type { FoundRecord, LedgerHome as Home } from "@/lib/ledger";
import { ValueChart } from "./ValueChart";
import { KARAT_LABEL, KIND_LABEL, day, grams, pct, signedPct, signedUsd, usd } from "./format";

/*
  The signed-in ledger home. It shows figures and takes edits; it computes
  nothing. Every dollar amount arrives from /api/ledger/items, where
  src/lib/ledger.ts derives it from src/lib/ask.ts.

  Wording rules kept on purpose: "gold content" and "share of melt"; no
  offer is called fair; nothing here forecasts a price or suggests selling
  or holding. A piece with no weight shows a per-gram value and asks for the
  weight. A plated or gold-filled piece is never valued.
*/

export type Piece = Home["pieces"][number];
export type LedgerData = Home & { updatesLive: boolean };

export interface Actions {
  add: (f: { name: string; karat: string; grams: string }) => Promise<string | null>;
  edit: (id: string, f: { name?: string; karat?: string; grams?: string | null }) => Promise<string | null>;
  remove: (id: string) => Promise<string | null>;
  prefs: (f: { move5?: boolean; monthly?: boolean }) => Promise<string | null>;
  found: (f: { add?: string[]; ignore?: string[] }) => Promise<string | null>;
  signOut: () => void;
}

const KARAT_CHOICES = ["10k", "14k", "18k", "22k", "24k"] as const;

function KaratChips({ value, onPick, extra }: { value: string; onPick: (k: string) => void; extra?: boolean }) {
  return (
    <div className="lg-cs" role="group" aria-label="Karat">
      {KARAT_CHOICES.map((k) => (
        <button key={k} type="button" className="lg-c" aria-pressed={value === k} onClick={() => onPick(k)}>
          {KARAT_LABEL[k]}
        </button>
      ))}
      {extra && (
        <>
          <button type="button" className="lg-c" aria-pressed={value === "not-sure"} onClick={() => onPick("not-sure")}>
            Not sure
          </button>
          <button type="button" className="lg-c" aria-pressed={value === "plated"} onClick={() => onPick("plated")}>
            Plated or gold-filled
          </button>
        </>
      )}
    </div>
  );
}

function pieceName(p: Piece): string {
  return p.name || KIND_LABEL[p.kind] || "Piece";
}

function PieceCard({ p, actions }: { p: Piece; actions: Actions }) {
  const [mode, setMode] = useState<"view" | "edit" | "remove">("view");
  const [name, setName] = useState(p.name ?? "");
  const [karat, setKarat] = useState<string>(p.karat);
  const [weight, setWeight] = useState(p.grams ? String(p.grams) : "");
  const [quick, setQuick] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run(fn: () => Promise<string | null>) {
    setBusy(true);
    setErr(null);
    const e = await fn();
    setBusy(false);
    if (e) setErr(e);
    else setMode("view");
  }

  const spec = [
    p.status === "plated" && p.karat !== "plated" ? "Plated or gold-filled" : KARAT_LABEL[p.karat],
    p.purity ? `${pct(p.purity)} gold` : null,
    `saved ${day(p.savedAt, true)}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const dir = (n: number | null) => (n === null || n === 0 ? "" : n > 0 ? "up" : "down");

  return (
    <article className="lg-card">
      <div className="lg-piece-top">
        {p.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="lg-thumb" src={p.photoUrl} alt="" />
        )}
        <div className="lg-grow">
          <h3 className="lg-name">{pieceName(p)}</h3>
          <p className="lg-spec">{spec}</p>
        </div>
      </div>

      {p.status === "plated" ? (
        <p className="lg-note">
          Not valued. A plated or gold-filled piece is a thin layer of gold over another metal, so its weight and
          karat don&apos;t give a gold content.{" "}
          {p.karat !== "plated"
            ? "The name carries a plated or gold-filled mark (GP, GF, HGE, 1/20). If the piece is solid gold, rename it."
            : "If the piece is solid gold, edit it and set the karat."}
        </p>
      ) : p.status === "needs-karat" ? (
        <div className="lg-note">
          <b>Which karat is stamped on it?</b> Look inside the band or on the clasp for 10K, 14K, 18K (or 417, 585,
          750). The ledger won&apos;t value a piece until its karat is set.
          <div style={{ marginTop: 10 }}>
            <KaratChips value="" onPick={(k) => void run(() => actions.edit(p.id, { karat: k }))} />
          </div>
        </div>
      ) : (
        <dl className="lg-figs">
          <div className="lg-fig">
            <dt>Weight</dt>
            {p.grams ? <dd>{grams(p.grams)}</dd> : <dd className="none">Not set</dd>}
          </div>
          <div className="lg-fig">
            <dt>Price per gram</dt>
            {p.perGram !== null ? (
              <dd>
                {usd(p.perGram)}
                <small>{KARAT_LABEL[p.karat]}, today</small>
              </dd>
            ) : (
              <dd className="none">Paused</dd>
            )}
          </div>
          <div className="lg-fig">
            <dt>Gold content</dt>
            {p.content !== null ? (
              <dd>
                {usd(p.content)}
                <small>today</small>
              </dd>
            ) : (
              <dd className="none">{p.grams ? "Paused" : "Needs a weight"}</dd>
            )}
          </div>
          <div className="lg-fig">
            <dt>Since saved</dt>
            {p.change !== null && p.changePct !== null ? (
              <dd className={dir(p.change)}>
                {signedUsd(p.change)}
                <small>
                  {signedPct(p.changePct)} from {usd(p.contentAtSave as number)}
                </small>
              </dd>
            ) : p.changePct !== null ? (
              <dd className={dir(p.changePct)}>
                {signedPct(p.changePct)}
                <small>per gram</small>
              </dd>
            ) : (
              <dd className="none">No saved price</dd>
            )}
          </div>
        </dl>
      )}

      {p.status === "needs-weight" && mode === "view" && (
        <form
          className="lg-note"
          onSubmit={(e) => {
            e.preventDefault();
            if (!quick.trim()) return setErr("Enter the weight in grams, for example 6.2.");
            void run(() => actions.edit(p.id, { grams: quick }));
          }}
        >
          <b>Add the weight to see a total.</b> Until then this piece shows a per-gram value only. We never guess
          a weight. A kitchen scale reads to the nearest gram; a pocket jewelry scale is closer.
          <div className="lg-row" style={{ marginTop: 10 }}>
            <label className="lg-l">
              Weight in grams
              <input
                className="lg-i"
                inputMode="decimal"
                placeholder="6.2"
                value={quick}
                onChange={(e) => setQuick(e.target.value)}
              />
            </label>
            <button className="lg-go" type="submit" disabled={busy}>
              Save weight
            </button>
          </div>
        </form>
      )}

      {mode === "edit" && (
        <form
          style={{ marginTop: 14 }}
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => actions.edit(p.id, { name, karat, grams: weight.trim() === "" ? null : weight }));
          }}
        >
          <label className="lg-l">
            Name <small>(only you see it)</small>
            <input
              className="lg-i"
              maxLength={60}
              placeholder="Dad's ring"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <span className="lg-l" style={{ marginBottom: 0 }}>
            Karat
          </span>
          <KaratChips value={karat} onPick={setKarat} extra />
          <label className="lg-l">
            Weight in grams <small>(leave blank if you haven&apos;t weighed it)</small>
            <input
              className="lg-i"
              inputMode="decimal"
              placeholder="6.2"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </label>
          <div className="lg-row">
            <button className="lg-go" type="submit" disabled={busy}>
              {busy ? "Saving" : "Save"}
            </button>
            <button className="lg-go alt" type="button" onClick={() => setMode("view")}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {mode === "remove" && (
        <div className="lg-note warn">
          Remove {pieceName(p)} from your ledger? Its photo is deleted with it.
          <div className="lg-row" style={{ marginTop: 10 }}>
            <button className="lg-go" type="button" disabled={busy} onClick={() => void run(() => actions.remove(p.id))}>
              {busy ? "Removing" : "Remove it"}
            </button>
            <button className="lg-go alt" type="button" onClick={() => setMode("view")}>
              Keep it
            </button>
          </div>
        </div>
      )}

      {err && <p className="lg-err" role="alert">{err}</p>}

      {mode === "view" && (
        <div className="lg-acts">
          <button className="lg-link" type="button" onClick={() => setMode("edit")}>
            {p.name ? "Edit" : "Name or edit"}
          </button>
          <button className="lg-link bad" type="button" onClick={() => setMode("remove")}>
            Remove
          </button>
        </div>
      )}
    </article>
  );
}

function AddPiece({ actions, first }: { actions: Actions; first: boolean }) {
  const [name, setName] = useState("");
  const [karat, setKarat] = useState("");
  const [weight, setWeight] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <form
      className="lg-card"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!karat) return setErr("Pick a karat, or choose Not sure.");
        setBusy(true);
        setErr(null);
        const e2 = await actions.add({ name, karat, grams: weight });
        setBusy(false);
        if (e2) return setErr(e2);
        setName("");
        setKarat("");
        setWeight("");
      }}
    >
      <p className="lg-k">Add a piece</p>
      <h2 className="lg-h2">{first ? "Start with one piece" : "Add another piece"}</h2>
      <p className="lg-p">Karat and grams are all it takes. The stamp is usually inside the band or on the clasp.</p>
      <span className="lg-l" style={{ marginBottom: 0 }}>
        Karat
      </span>
      <KaratChips value={karat} onPick={setKarat} extra />
      {karat === "plated" && (
        <p className="lg-note" style={{ margin: "0 0 14px" }}>
          You can keep it on the list, but it won&apos;t be valued: plated and gold-filled pieces are a thin layer of
          gold over another metal.
        </p>
      )}
      <div className="lg-row" style={{ marginBottom: 14 }}>
        <label className="lg-l">
          Weight in grams <small>(optional)</small>
          <input
            className="lg-i"
            inputMode="decimal"
            placeholder="6.2"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </label>
        <label className="lg-l">
          Name <small>(optional)</small>
          <input
            className="lg-i"
            maxLength={60}
            placeholder="Dad's ring"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      </div>
      <button className="lg-go" type="submit" disabled={busy}>
        {busy ? "Adding" : "Add to my ledger"}
      </button>
      {err && <p className="lg-err" role="alert">{err}</p>}
      <p className="lg-s">
        No weight yet? Leave it blank and the piece shows a per-gram value. Rather start from a photo?{" "}
        <Link href="/ask">Use the estimate tool</Link>.
      </p>
    </form>
  );
}

function Switch({
  checked,
  disabled,
  onChange,
  title,
  note,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
  title: string;
  note: string;
}) {
  return (
    <label className="lg-sw">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i aria-hidden="true" />
      <span>
        <b>{title}</b>
        <span>{note}</span>
      </span>
    </label>
  );
}

function Updates({ data, actions }: { data: LedgerData; actions: Actions }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function set(f: { move5?: boolean; monthly?: boolean }) {
    setBusy(true);
    setErr(null);
    const e = await actions.prefs(f);
    setBusy(false);
    if (e) setErr(e);
  }
  return (
    <section className="lg-card" aria-label="Value updates">
      <p className="lg-k">Value updates</p>
      <Switch
        checked={data.updates.move5}
        disabled={busy}
        onChange={(v) => void set({ move5: v })}
        title="Email me when my gold's value moves 5% or more"
        note="Up or down, measured from today's gold price, then from the last email."
      />
      <Switch
        checked={data.updates.monthly}
        disabled={busy}
        onChange={(v) => void set({ monthly: v })}
        title="Send me a monthly summary"
        note="What your gold is worth, piece by piece, once a month."
      />
      {err && <p className="lg-err" role="alert">{err}</p>}
      <p className="lg-s">
        Sent to {data.email}. Every email has a one-click unsubscribe.
        {!data.updatesLive &&
          " Offramp hasn't started sending these emails yet. Your choice is saved and applies from the day it does."}
      </p>
    </section>
  );
}

function describe(r: FoundRecord): string {
  return r.pieces
    .slice(0, 4)
    .map((x) => `${KARAT_LABEL[x.karat]} ${KIND_LABEL[x.kind].toLowerCase()}${x.grams ? `, ${grams(x.grams)}` : ", no weight"}`)
    .join("; ")
    .concat(r.pieces.length > 4 ? `; and ${r.pieces.length - 4} more` : "");
}

function AlsoFound({ data, actions }: { data: LedgerData; actions: Actions }) {
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState<string | null>(null);
  if (data.alsoFound.length === 0) return null;
  async function act(leadId: string, what: "add" | "ignore") {
    setBusy(leadId);
    setErr(null);
    const e = await actions.found(what === "add" ? { add: [leadId] } : { ignore: [leadId] });
    setBusy("");
    if (e) setErr(e);
  }
  return (
    <section className="lg-card" aria-label="Also found under this email">
      <p className="lg-k">Also found under this email</p>
      <p className="lg-p" style={{ marginBottom: 10 }}>
        These were saved with {data.email}, but not in the visit you signed in from, so they aren&apos;t in your
        ledger. Add the ones that are yours and ignore the rest.
      </p>
      {data.alsoFound.map((r) => (
        <div className="lg-found" key={r.leadId}>
          <p>
            {r.pieces.length} {r.pieces.length === 1 ? "piece" : "pieces"}
            {r.savedAt ? `, saved ${day(r.savedAt, true)}` : ""}
            <small>{describe(r)}</small>
          </p>
          <div className="lg-row">
            <button className="lg-go" type="button" disabled={busy !== ""} onClick={() => void act(r.leadId, "add")}>
              Add to my ledger
            </button>
            <button className="lg-go alt" type="button" disabled={busy !== ""} onClick={() => void act(r.leadId, "ignore")}>
              Ignore
            </button>
          </div>
        </div>
      ))}
      {err && <p className="lg-err" role="alert">{err}</p>}
    </section>
  );
}

export function LedgerHome({ data, actions, notice }: { data: LedgerData; actions: Actions; notice: string | null }) {
  const t = data.total;
  const n = data.pieces.length;
  const waiting = [
    t.needWeight ? `${t.needWeight} ${t.needWeight === 1 ? "needs" : "need"} a weight` : "",
    t.needKarat ? `${t.needKarat} ${t.needKarat === 1 ? "needs" : "need"} a karat` : "",
    t.plated ? `${t.plated} plated or gold-filled, not valued` : "",
  ].filter(Boolean);
  const dir = t.change === null || t.change === 0 ? "" : t.change > 0 ? "up" : "down";

  return (
    <>
      <header className="lg-band">
        <div className="lg-wrap">
          <p className="lg-k">The Gold Ledger</p>
          <h1 className="lg-h1">Your gold today</h1>
          <div className="lg-who">
            <span>
              {data.email} · {n} {n === 1 ? "piece" : "pieces"}
            </span>
            <button type="button" onClick={actions.signOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="lg-wrap lg-body">
        {notice && <p className="lg-note" style={{ margin: "0 0 12px" }} role="status">{notice}</p>}

        <section className="lg-card" aria-label="Total">
          <p className="lg-k">Gold content today</p>
          {data.priceStale ? (
            <p className="lg-note warn" style={{ marginTop: 0 }}>
              {data.spotAsOf
                ? `The gold price hasn't updated since ${day(data.spotAsOf, true)}, so today's values are paused.`
                : "The gold price isn't loading right now, so today's values are paused."}{" "}
              Your pieces are saved. Figures return with the next price.
            </p>
          ) : t.content !== null ? (
            <>
              <p className="lg-n">{usd(t.content)}</p>
              {t.change !== null && t.changePct !== null && (
                <p className={`lg-delta ${dir}`}>
                  {signedUsd(t.change)} ({signedPct(t.changePct)}) <small>since saved</small>
                </p>
              )}
            </>
          ) : (
            <p className="lg-p" style={{ marginBottom: 0 }}>
              {n === 0
                ? "Nothing here yet. Add a piece below by karat and grams."
                : "No total yet. A piece needs both a karat and a weight to be counted."}
            </p>
          )}

          {!data.priceStale && (
            <ul className="lg-rows">
              {data.spot !== null && data.spotAsOf && (
                <li>
                  <span>
                    Gold price
                    <small>recorded {day(data.spotAsOf, true)}</small>
                  </span>
                  <b>
                    {usd(data.spot)}
                    <small>per troy ounce</small>
                  </b>
                </li>
              )}
              {n > 0 && (
                <li>
                  <span>
                    Pieces counted
                    {waiting.length > 0 && <small>{waiting.join(" · ")}</small>}
                  </span>
                  <b>
                    {t.counted} of {n}
                  </b>
                </li>
              )}
              {t.shareLow !== null && t.shareHigh !== null && (
                <li>
                  <span>
                    At an 80% to 90% share of melt
                    <small>
                      A buyer pays a share of melt: testing, refining and their margin come out of the gold content.
                      Ask any buyer what share they pay.
                    </small>
                  </span>
                  <b>
                    {usd(t.shareLow)} to {usd(t.shareHigh)}
                  </b>
                </li>
              )}
            </ul>
          )}

          {!data.priceStale && t.content !== null && <ValueChart series={data.history} />}
        </section>

        <AlsoFound data={data} actions={actions} />

        {n > 0 && (
          <>
            <div className="lg-sec">
              <p className="lg-k">Your pieces</p>
            </div>
            {data.pieces.map((p) => (
              <PieceCard key={`${p.id}:${p.name}:${p.karat}:${p.grams}`} p={p} actions={actions} />
            ))}
          </>
        )}

        <div className="lg-sec" />
        <AddPiece actions={actions} first={n === 0} />
        <Updates data={data} actions={actions} />

        <p className="lg-s">
          Gold content is the value of the gold in a piece: weight × purity × the day&apos;s gold price. It is not an
          offer and it is not a forecast. Karat and weight are as you entered them; an assay, a test of the metal,
          settles both. Questions? <Link href="/appraise">Send a note or a photo</Link> or{" "}
          <Link href="/consult">book a consultation</Link>.
        </p>
        <div className="lg-foot">
          <span>Offramp · The Gold Ledger</span>
          <span>{data.spotAsOf ? `Gold price recorded ${day(data.spotAsOf, true)}` : "Austin, Texas"}</span>
        </div>
      </div>
    </>
  );
}
