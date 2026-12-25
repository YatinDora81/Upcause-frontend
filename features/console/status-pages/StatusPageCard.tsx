import type { ReactElement } from "react";
import { Button, Tag } from "@/components/kit";
import { Card } from "@/features/console/kit";
import type { StatusPage } from "@/lib/api/contracts";
import { PagePreview } from "./PagePreview";
import { COPY } from "./status-pages.copy";

export interface StatusPageCardProps {
  readonly page: StatusPage;
  readonly timeZone: string;
  /** `can("member")` — the whole button row is withheld from a viewer. */
  readonly canEdit: boolean;
  readonly onPostUpdate: () => void;
  readonly onEdit: () => void;
  readonly onAddDomain: () => void;
  readonly onDelete: () => void;
  readonly onCheckDomain: (domainId: string) => void;
}

/**
 * 54 §12.1 — one card per status page.
 *
 * The spec calls the button row a "card footer"; `card(title, body, action)` puts the third
 * argument inside `header.bh`, so it renders at the top. That placement is the source's.
 */
export function StatusPageCard({
  page,
  timeZone,
  canEdit,
  onPostUpdate,
  onEdit,
  onAddDomain,
  onDelete,
  onCheckDomain,
}: StatusPageCardProps): ReactElement {
  const title = (
    <>
      {page.title}{" "}
      {page.published ? (
        <Tag status="live" text={COPY.card.published} />
      ) : (
        <Tag status="paused" text={COPY.card.draft} />
      )}
    </>
  );

  const actions = canEdit ? (
    <div className="row">
      <Button small kind="btn-f" label={COPY.card.postUpdate} onClick={onPostUpdate} />
      <Button small label={COPY.card.edit} onClick={onEdit} />
      <Button small label={COPY.card.addDomain} onClick={onAddDomain} />
      <Button small kind="btn-d" label={COPY.card.remove} onClick={onDelete} />
    </div>
  ) : null;

  return (
    <Card title={title} action={actions}>
      <PagePreview
        slug={page.slug}
        components={page.components}
        domains={page.domains}
        subscribers={page.subscribers}
        updates={page.updates}
        timeZone={timeZone}
        onCheckDomain={onCheckDomain}
      />
    </Card>
  );
}
