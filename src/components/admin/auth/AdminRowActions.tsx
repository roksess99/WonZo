"use client";

import { useActionState, useId, useState } from "react";
import { disableAction, enableAction, resendAction, resetAction, roleAction, type ManageState } from "@/app/beheer/beheerders/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { ROLES, type Role } from "@/lib/admin/permissions";
import { interpolate } from "@/lib/text";
import { useBeginOutcome } from "../outcome";
import { actionRow, Button, confirmClass, ConfirmText, controlClass, FormStatus, returnFocus } from "../ui";

type Labels = AdminMessages["admins"];

export function manageError(s: ManageState, m: Labels): string | null {
  return s.ok === false ? m.errors[s.error] : null;
}

/** One change with its own confirmation, saying what will happen to whom (docs/BEHEER.md § Hoe een beheerscherm eruitziet). */
function Confirmed({
  adminId,
  name,
  action,
  label,
  text,
  confirm,
  done,
  danger,
  m,
  extra,
}: {
  adminId: number;
  name: string;
  action: (s: ManageState, f: FormData) => Promise<ManageState>;
  label: string;
  text: string;
  confirm: string;
  done: string;
  danger?: boolean;
  m: Labels;
  extra?: { name: string; value: string };
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const begin = useBeginOutcome();
  // Disabling or enabling swaps the buttons: the page keeps the answer.
  const [state, act, busy] = useActionState<ManageState, FormData>(async (previous, form) => {
    const report = begin(name);
    const next = await action(previous, form);
    if (next.ok) report({ tone: "good", text: done });
    return next;
  }, { ok: null });
  const error = manageError(state, m);
  return (
    <div className="flex flex-col gap-2">
      {!open ? (
        <Button id={`${id}-open`} type="button" variant={danger ? "danger" : "secondary"} onClick={() => setOpen(true)}>
          {label}
        </Button>
      ) : (
        <form action={act} className={danger ? confirmClass : "flex flex-col gap-3 rounded-md bg-background p-4"}>
          <input type="hidden" name="adminId" value={adminId} />
          {extra ? <input type="hidden" name={extra.name} value={extra.value} /> : null}
          <ConfirmText>{text}</ConfirmText>
          <div className={actionRow}>
            <Button type="submit" variant={danger ? "dangerSolid" : "primary"} aria-disabled={busy} onClick={(e) => busy && e.preventDefault()}>
              {confirm}
            </Button>
            <Button type="button" variant="link" onClick={() => returnFocus(`${id}-open`, () => setOpen(false))}>
              {m.cancel}
            </Button>
          </div>
        </form>
      )}
      <FormStatus error={error} done="" />
    </div>
  );
}

/** The changes an owner can make to another admin. Never to themselves: the server refuses that too. */
export function AdminRowActions({ admin, m, roles }: { admin: { id: number; name: string; role: Role; status: "active" | "invited" | "disabled" }; m: Labels; roles: AdminMessages["roles"] }) {
  const id = useId();
  const [role, setRole] = useState<Role>(admin.role);
  const v = { name: admin.name, role: roles[role].toLowerCase() };
  return (
    <div className="flex flex-col gap-3">
      {admin.status !== "disabled" ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-role`} className="text-body-sm font-medium">
              {interpolate(m.roleLabel, { name: admin.name })}
            </label>
            <select id={`${id}-role`} value={role} onChange={(e) => setRole(e.target.value as Role)} className={controlClass}>
              {ROLES.map((r) => (
                <option key={r} value={r} className="bg-surface text-foreground">
                  {roles[r]}
                </option>
              ))}
            </select>
          </div>
          {role !== admin.role ? <Confirmed adminId={admin.id} name={admin.name} action={roleAction} label={m.roleSave} text={interpolate(m.roleText, v)} confirm={m.roleConfirm} done={m.roleDone} m={m} extra={{ name: "role", value: role }} /> : null}
        </div>
      ) : null}
      <div className={actionRow}>
        {admin.status === "invited" ? <Confirmed adminId={admin.id} name={admin.name} action={resendAction} label={m.resend} text={interpolate(m.resendText, v)} confirm={m.resend} done={m.resendDone} m={m} /> : null}
        {admin.status === "active" ? <Confirmed adminId={admin.id} name={admin.name} action={resetAction} label={m.reset} text={interpolate(m.resetText, v)} confirm={m.resetConfirm} done={m.resetDone} danger m={m} /> : null}
        {admin.status === "disabled" ? (
          <Confirmed adminId={admin.id} name={admin.name} action={enableAction} label={m.enable} text={interpolate(m.enableText, v)} confirm={m.enable} done={m.enableDone} m={m} />
        ) : (
          <Confirmed adminId={admin.id} name={admin.name} action={disableAction} label={m.disable} text={interpolate(m.disableText, v)} confirm={m.disableConfirm} done={m.disableDone} danger m={m} />
        )}
      </div>
    </div>
  );
}
