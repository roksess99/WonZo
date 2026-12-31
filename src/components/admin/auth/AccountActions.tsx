"use client";

import { useActionState, useId, useState } from "react";
import { logoutEverywhereAction, renewCodesAction, type RenewState } from "@/app/beheer/inloggen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { actionRow, Button, confirmClass, ConfirmText, returnFocus, TextField } from "../ui";
import { RecoveryCodes } from "./RecoveryCodes";

/** "Log out everywhere", with a confirmation: it ends this session too. */
export function LogoutEverywhere({ m }: { m: AdminMessages["account"] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!open)
    return (
      <Button id={id} type="button" variant="danger" onClick={() => setOpen(true)}>
        {m.logoutAll}
      </Button>
    );
  return (
    <form action={logoutEverywhereAction} className={confirmClass}>
      <ConfirmText>{m.logoutAllText}</ConfirmText>
      <div className={actionRow}>
        <Button type="submit" variant="dangerSolid">
          {m.logoutAllConfirm}
        </Button>
        <Button type="button" variant="link" onClick={() => returnFocus(id, () => setOpen(false))}>
          {m.cancel}
        </Button>
      </div>
    </form>
  );
}

/** New recovery codes, confirmed with a code from the app; shown once. */
export function RenewCodes({ m, credentials }: { m: AdminMessages["account"]; credentials: AdminMessages["credentials"] }) {
  const id = useId();
  const [state, action, busy] = useActionState<RenewState, FormData>(renewCodesAction, { kind: "form", error: null });
  if (state.kind === "done") return <RecoveryCodes codes={state.codes} m={credentials} href="/beheer/account" next={credentials.codesConfirm} />;
  const error = state.error === "code" ? m.renewError : state.error === "not-configured" ? m.notConfigured : state.error === "access" ? m.renewError : null;
  return (
    <form action={action} className="flex flex-col gap-3">
      <p>{m.renewText}</p>
      <TextField
        id={`${id}-code`}
        label={m.renewCode}
        error={error}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        required
        maxLength={6}
        width="w-32"
        className="font-mono tabular-nums"
      />
      <div>
        <Button type="submit" variant="primary" aria-disabled={busy} onClick={(e) => busy && e.preventDefault()}>
          {busy ? credentials.busy : m.renewSubmit}
        </Button>
      </div>
    </form>
  );
}
