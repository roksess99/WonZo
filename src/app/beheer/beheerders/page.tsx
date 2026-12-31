import { dateTime } from "@/components/admin/format";
import { AdminRowActions } from "@/components/admin/auth/AdminRowActions";
import { InviteAdminForm } from "@/components/admin/auth/InviteAdminForm";
import { Card, NewPanel, Notice, PageHeader, StatusBadge, toneOf } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/access";
import { listAdmins } from "@/lib/admin/auth";
import { adminMessages } from "@/lib/admin/messages";
import { getPool, hasDatabase } from "@/lib/db";
import { interpolate } from "@/lib/text";

export async function generateMetadata() {
  await requirePage("beheerders");
  return { title: adminMessages().admins.title };
}

/**
 * Who may use the panel (D-07, docs/BEHEER.md § Beheerders): three fixed
 * roles, invitations, and the changes an owner makes to another admin.
 * Permission "beheerders": only the owner's role.
 */
export default async function AdminsPage() {
  const admin = await requirePage("beheerders");
  const all = adminMessages();
  const m = all.admins;
  const rows = hasDatabase
    ? await listAdmins(getPool()).catch((err: unknown) => {
        console.error("[beheer/beheerders]", (err as { code?: unknown }).code ?? (err instanceof Error ? err.name : "unknown"));
        return null;
      })
    : [];
  return (
    <>
      <PageHeader title={m.title} intro={m.intro} />
      {rows === null ? (
        <Notice tone="danger">
          <p className="font-medium">{all.dashboard.loadError}</p>
        </Notice>
      ) : (
        <Card aria-label={m.title}>
          <ul className="flex flex-col">
            {rows.map((r) => {
              const self = admin.actor === `admin:${r.id}`;
              return (
                <li key={r.id} className="flex flex-col gap-3 border-b border-line py-4 last:border-b-0 xl:flex-row xl:items-start xl:justify-between">
                  <div className="flex min-w-0 flex-col gap-1 break-words">
                    <p className="flex flex-wrap items-center gap-x-3 font-medium">
                      <span>
                        {r.name} {self ? <span className="text-muted">{m.you}</span> : null}
                      </span>
                      <StatusBadge tone={toneOf(r.status)}>{m.status[r.status]}</StatusBadge>
                    </p>
                    <p className="text-body-sm">{all.roles[r.role]}</p>
                    <p className="break-all text-body-sm">{r.email}</p>
                    <p className="text-body-sm text-muted tabular-nums">
                      {m.colLastSeen}: {r.lastSeenAt ? dateTime(r.lastSeenAt) : m.never}
                      {r.status === "invited" ? ` · ${r.inviteExpiresAt ? interpolate(m.inviteValidUntil, { date: dateTime(r.inviteExpiresAt) }) : m.inviteWaiting}` : ""}
                    </p>
                  </div>
                  {self ? null : <AdminRowActions admin={{ id: r.id, name: r.name, role: r.role, status: r.status }} m={m} roles={all.roles} />}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <NewPanel summary={m.inviteTitle}>
        <p className="max-w-prose">{m.inviteText}</p>
        <InviteAdminForm m={m} roles={all.roles} hints={all.roleHints} />
      </NewPanel>
    </>
  );
}
