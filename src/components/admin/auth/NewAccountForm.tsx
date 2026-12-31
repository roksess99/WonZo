"use client";

import { useActionState, useId, useSyncExternalStore, type ReactNode } from "react";
import { acceptInviteAction, setupAction, type NewAccountState } from "@/app/beheer/inloggen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import type { Enrolment } from "@/lib/admin/enrol";
import { Button, TextField } from "../ui";
import { keepCodes, keptCodes, subscribeCodes } from "./kept-codes";
import { RecoveryCodes } from "./RecoveryCodes";

/** No enrolment: the page was drawn again after the account was made; `closed` is what it says without codes to show. */
type Opening = { enrolment: Enrolment } | { enrolment: null; closed: ReactNode };
type Props = Opening & { m: AdminMessages["credentials"]; submit: string; doneTitle: string } & ({ mode: "setup"; setup: AdminMessages["setup"] } | { mode: "invite"; token: string });

/**
 * A new account in one form: (for the first owner: the setup key, name and
 * address), a password, the app linked with the QR code, and its first code
 * to prove it works. Then the recovery codes, once (./kept-codes.ts: they
 * outlive the redraw that follows the session cookie).
 */
export function NewAccountForm(props: Props) {
  const id = useId();
  const { m } = props;
  const of = props.mode === "setup" ? "setup" : props.token;
  const codes = useSyncExternalStore(subscribeCodes, () => keptCodes(of), () => null);
  const [state, action, busy] = useActionState<NewAccountState, FormData>(async (previous, form) => {
    const next = await (props.mode === "setup" ? setupAction : acceptInviteAction)(previous, form);
    if (next.kind === "done") keepCodes(of, next.codes);
    return next;
  }, { kind: "form", error: null, name: "", email: "" });
  const shown = codes ?? (state.kind === "done" ? state.codes : null);
  if (shown) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="font-display text-h2 font-bold">{props.doneTitle}</h2>
        <RecoveryCodes codes={shown} m={m} href="/beheer" next={`${m.codesConfirm} — ${m.toPanel}`} />
      </div>
    );
  }
  if (!props.enrolment) return props.closed;
  const { enrolment } = props;
  const err = state.kind === "form" ? state.error : null;
  const message = (keys: readonly string[]) => (err && keys.includes(err) ? m.errors[err as keyof typeof m.errors] : null);
  const general = message(["rate-limit", "not-configured", "closed", "invalid"]);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="pending" value={enrolment.pending} />
      {props.mode === "invite" ? <input type="hidden" name="token" value={props.token} /> : null}
      {props.mode === "setup" ? (
        <>
          <TextField id={`${id}-token`} label={props.setup.tokenLabel} hint={props.setup.tokenHint} error={message(["setup-token"])} name="setupToken" type="password" autoComplete="off" required maxLength={200} />
          <TextField id={`${id}-name`} label={props.setup.name} hint={props.setup.nameHint} error={message(["name"])} name="name" autoComplete="name" required maxLength={80} defaultValue={state.kind === "form" ? state.name : ""} />
          <TextField id={`${id}-email`} label={props.setup.email} error={message(["email"])} name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={state.kind === "form" ? state.email : ""} />
        </>
      ) : null}
      <TextField
        id={`${id}-password`}
        label={m.passwordLabel}
        hint={m.passwordHint}
        error={message(["password-short", "password-long", "password-is-email"])}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={12}
        maxLength={800}
      />
      <section aria-labelledby={`${id}-app`} className="flex flex-col gap-3">
        <h2 id={`${id}-app`} className="font-display text-h2 font-bold">
          {m.appTitle}
        </h2>
        <p>{m.appText}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URI made on the server; next/image does not optimise it */}
        <img src={enrolment.qrDataUri} alt={m.qrAlt} width={220} height={220} className="h-[220px] w-[220px]" />
        <p className="text-body-sm">{m.manual}</p>
        <p className="font-mono text-body tabular-nums break-all">{enrolment.manualKey}</p>
        <TextField
          id={`${id}-code`}
          label={m.codeLabel}
          hint={m.codeHint}
          error={message(["code"])}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
          maxLength={6}
          width="w-32"
          className="font-mono tabular-nums"
        />
      </section>
      <p role="alert" className="text-body-sm font-medium text-danger empty:hidden">
        {general}
      </p>
      <div>
        <Button type="submit" variant="primary" aria-disabled={busy} onClick={(e) => busy && e.preventDefault()}>
          {busy ? m.busy : props.submit}
        </Button>
      </div>
    </form>
  );
}
