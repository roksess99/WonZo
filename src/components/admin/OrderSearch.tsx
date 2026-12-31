"use client";

import { useActionState, useState } from "react";
import { searchAction, type SearchState } from "@/app/beheer/bestellingen/actions";
import type { AdminMessages } from "@/lib/admin/messages";
import { Button, hintClass, inputClass } from "./ui";
import { OrderTable } from "./OrderTable";

/** By order number or e-mail address: the two things a customer calls with (docs/BEHEER.md § De lijst). */
export function OrderSearch({ m }: { m: AdminMessages }) {
  const [state, action, pending] = useActionState<SearchState, FormData>(searchAction, { kind: "idle" });
  // Controlled, so React's reset after a form action does not empty it (docs/BEHEER.md: a failed form keeps its values).
  const [term, setTerm] = useState("");
  const message =
    state.kind === "invalid" ? m.orders.searchInvalid : state.kind === "denied" ? m.actions.errorAccess : state.kind === "results" && !state.rows.length ? m.orders.searchNone : null;
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-1">
        <label htmlFor="zoek" className="font-medium">
          {m.orders.searchLabel}
        </label>
        <p id="zoek-hint" className={hintClass}>
          {m.orders.searchHint}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="zoek"
            name="zoek"
            type="search"
            autoComplete="off"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            aria-describedby="zoek-hint zoek-status"
            className={`${inputClass} sm:flex-1`}
          />
          <Button type="submit" aria-disabled={pending}>
            {pending ? m.actions.busy : m.orders.searchButton}
          </Button>
        </div>
      </form>
      <p id="zoek-status" role="status" className="text-body-sm">
        {message}
      </p>
      {state.kind === "results" && state.rows.length ? <OrderTable rows={state.rows} m={m} caption={m.orders.searchResults} /> : null}
    </div>
  );
}
