import { LogoutEverywhere, RenewCodes } from "@/components/admin/auth/AccountActions";
import { actionRow, Button, Card, PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { readAccount } from "@/lib/admin/auth";
import { adminMessages } from "@/lib/admin/messages";
import { getPool, hasDatabase } from "@/lib/db";
import { interpolate } from "@/lib/text";
import { logoutAction } from "../inloggen/actions";

export async function generateMetadata() {
  await requirePage(null);
  return { title: adminMessages().account.title };
}

/** One's own account: who, which role, the sessions, the recovery codes. Every admin, no permission needed. */
export default async function AccountPage() {
  const admin = await requirePage(null);
  const all = adminMessages();
  const m = all.account;
  const id = Number(admin.id);
  const account = hasDatabase && Number.isSafeInteger(id) ? await readAccount(getPool(), id) : null;
  return (
    <>
      <PageHeader title={m.title} />
      {/* The name left the header for this page (WZ-7). */}
      <p>{interpolate(all.nav.signedInAs, { name: admin.name })}</p>
      {!account ? (
        <p className="max-w-prose text-muted">{m.local}</p>
      ) : (
        <>
          <Card aria-label={m.title} gap="gap-2">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              <dt className="text-muted">{m.name}</dt>
              <dd>{account.name}</dd>
              <dt className="text-muted">{m.email}</dt>
              <dd className="break-all">{account.email}</dd>
              <dt className="text-muted">{m.role}</dt>
              <dd>{all.roles[account.role]}</dd>
            </dl>
          </Card>
          <Card titleId="sessies" title={interpolate(m.sessions, { count: account.sessions })}>
            <p className="text-body-sm text-muted">{m.sessionsHint}</p>
            <div className={actionRow}>
              <form action={logoutAction}>
                <Button type="submit">{m.logout}</Button>
              </form>
              <LogoutEverywhere m={m} />
            </div>
          </Card>
          <Card titleId="herstel" title={m.renewTitle}>
            <p className={account.recoveryCodesLeft <= 2 ? "font-medium text-danger" : ""}>
              {interpolate(m.codesLeft, { count: account.recoveryCodesLeft })}
              {account.recoveryCodesLeft <= 2 ? ` ${m.codesLow}` : ""}
            </p>
            <RenewCodes m={m} credentials={all.credentials} />
          </Card>
        </>
      )}
    </>
  );
}
