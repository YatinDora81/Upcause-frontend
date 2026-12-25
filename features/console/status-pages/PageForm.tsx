"use client";

import { useState, type ReactElement } from "react";
import {
  Form,
  type FieldOption,
  type FieldSpec,
  type FormErrorMap,
  type FormValues,
} from "@/features/console/kit";
import type { Role, StatusComponent, StatusPage } from "@/lib/api/contracts";
import { closeDlg, need, openDlg, toast, useApi } from "@/lib/store";
import { COPY } from "./status-pages.copy";

const NONE: FormErrorMap = {};

/** The id/name pairs the `shows` checkbox group is built from. */
export interface PageTarget {
  readonly id: string;
  readonly name: string;
}

export interface PageFormProps {
  /** `null` creates; a page edits it in place. */
  readonly page: StatusPage | null;
  readonly groups: readonly PageTarget[];
  readonly monitors: readonly PageTarget[];
}

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

const list = (values: FormValues, name: string): readonly string[] => {
  const value = values[name];
  return typeof value === "string" ? [value] : (value ?? []);
};

/**
 * 54 §12.1 — `pageForm(p)`, shared by `new-page` and `edit-page`.
 *
 * Every rule ("1 to 100 characters.", "3 to 50 lowercase letters, digits and hyphens.",
 * "That address is taken.") lives behind `statusPages.upsertPage`; this form posts the whole
 * document and renders the field map the seam hands back.
 */
export function PageForm({ page, groups, monitors }: PageFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const options: readonly FieldOption[] = [
    ...groups.map((g): FieldOption => [`g:${g.id}`, COPY.page.groupOption(g.name)]),
    ...monitors.map((m): FieldOption => [`m:${m.id}`, m.name]),
  ];

  const fields: readonly FieldSpec[] = [
    {
      kind: "input",
      name: "title",
      label: COPY.page.title,
      value: page ? page.title : "",
      placeholder: COPY.page.titlePlaceholder,
    },
    {
      kind: "input",
      name: "slug",
      label: COPY.page.slug,
      value: page ? page.slug : "",
      placeholder: COPY.page.slugPlaceholder,
      hint: COPY.page.slugHint,
    },
    {
      kind: "checks",
      name: "shows",
      label: COPY.page.shows,
      options,
      value: page ? page.components.map((c) => (c.group ? `g:${c.group}` : `m:${c.monitor}`)) : [],
    },
    {
      kind: "checks",
      name: "published",
      label: COPY.page.visibility,
      options: [["1", COPY.page.publishedOption]],
      // A new page starts published; an existing one keeps its own state.
      value: !page || page.published ? ["1"] : [],
    },
  ];

  const submit = (values: FormValues): void => {
    if (!api) return;
    // The name is snapshotted at save time; the seam re-reads it, and this is its fallback.
    const components: StatusComponent[] = list(values, "shows").map((x) => {
      const id = x.slice(2);
      return x.startsWith("g:")
        ? { name: groups.find((g) => g.id === id)?.name ?? "", group: id }
        : { name: monitors.find((m) => m.id === id)?.name ?? "", monitor: id };
    });

    void (async () => {
      const result = await api.statusPages.upsertPage({
        id: page?.id,
        title: str(values, "title"),
        slug: str(values, "slug"),
        published: list(values, "published").length > 0,
        components,
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      closeDlg();
      toast(page ? COPY.page.saved : COPY.page.created, "ok");
    })();
  };

  return (
    <Form
      name="page"
      fields={fields}
      submitLabel={page ? COPY.page.saveSubmit : COPY.page.createSubmit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
      // The source appends the id as a hidden input; `vals(f)` reads it back out of the DOM.
      extra={<input type="hidden" name="id" value={page ? page.id : ""} readOnly />}
    />
  );
}

/** `ACT["new-page"]` — member+, and the denial toast is `need()`'s own. */
export function openNewPage(
  role: Role | undefined,
  groups: readonly PageTarget[],
  monitors: readonly PageTarget[],
): void {
  if (!need(role, "member")) return;
  openDlg(COPY.page.newTitle, <PageForm page={null} groups={groups} monitors={monitors} />, {
    wide: true,
  });
}

/** `ACT["edit-page"]` — deliberately **not** role-gated; only the button is hidden (§10.3.2). */
export function openEditPage(
  page: StatusPage,
  groups: readonly PageTarget[],
  monitors: readonly PageTarget[],
): void {
  openDlg(COPY.page.editTitle, <PageForm page={page} groups={groups} monitors={monitors} />, {
    wide: true,
  });
}
