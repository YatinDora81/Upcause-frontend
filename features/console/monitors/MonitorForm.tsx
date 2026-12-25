"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent, type ReactElement } from "react";
import { Button, Spinner } from "@/components/kit";
import {
  Field,
  FormFooter,
  Note,
  Row,
  readFormValues,
  specValue,
  useFormErrors,
  type FieldOption,
  type FieldSpec,
  type FormValue,
  type FormValues,
} from "@/features/console/kit";
import type {
  Group,
  Monitor,
  MonitorInput,
  Policy,
  RegionId,
  Role,
  UpcauseApi,
} from "@/lib/api/contracts";
import { IVS, LIGHT, PLANS, REGIONS, TYPES, WEB, type Plan } from "@/lib/constants/domain";
import { monitorHref } from "@/lib/constants/routes";
import { causeWords } from "@/lib/format/text";
import { consoleStore } from "@/lib/store/consoleStore";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useUi } from "@/lib/store/useConsole";
import { FORM, PROBE, TOAST } from "./monitors.copy";
import { readMonitor } from "./readMonitor";
import { useProbeTest } from "./useProbeTest";

/** 53 §5.1 `pre` — values a caller pre-fills a NEW monitor with (52 §4.2's `?url=` flow). */
export interface MonitorPrefill {
  readonly name?: string;
  readonly target?: string;
}

export interface MonitorFormProps {
  /** `null` creates. On edit the type and the address are both frozen (53 §5.1, §5.6). */
  readonly monitor: Monitor | null;
  readonly plan: Plan;
  readonly policies: readonly Policy[];
  readonly groups: readonly Group[];
  /** `db.monitors` at the moment the dialog opened — the ceiling and duplicate checks. */
  readonly monitors: readonly Monitor[];
  readonly prefill?: MonitorPrefill;
  /** 52 §4.2 — the first-run dialog submits itself the moment it opens. */
  readonly autoSubmit?: boolean;
}

const pair = (value: string): FieldOption => [value, value];

/** 53 §5.1 — the twenty fields, in exact DOM order. */
function fieldsOf(props: MonitorFormProps): readonly FieldSpec[] {
  const { monitor, plan, policies, groups, prefill } = props;
  const editing = monitor !== null;
  const spec = monitor?.spec ?? {};
  const light = { field: "type", in: LIGHT };
  const web = { field: "type", in: WEB };
  const sealed = spec.headers ?? [];

  const list: (FieldSpec | null)[] = [
    editing
      ? null
      : {
          kind: "select",
          name: "type",
          label: FORM.type,
          value: "http",
          options: Object.entries(TYPES).map(([key, labels]): FieldOption => [key, labels[0]]),
        },
    {
      kind: "input",
      name: "name",
      label: FORM.name,
      value: monitor?.name ?? prefill?.name ?? "",
      placeholder: FORM.namePlaceholder,
    },
    {
      kind: "input",
      name: "target",
      label: FORM.target,
      value: monitor?.target ?? prefill?.target ?? "",
      placeholder: FORM.targetPlaceholder,
      hint: editing ? FORM.targetHintEdit : FORM.targetHintNew,
      showWhen: { field: "type", in: FORM.targetTypes },
      attrs: editing ? { readOnly: true } : undefined,
    },
    {
      kind: "select",
      name: "interval",
      label: FORM.interval,
      value: String(monitor?.interval ?? Math.max(60, plan.min)),
      options: IVS.map(([seconds, label]): FieldOption => [
        String(seconds),
        label + (seconds < plan.min ? FORM.intervalGated : ""),
      ]),
      showWhen: light,
      width: "half",
    },
    {
      kind: "select",
      name: "confirm",
      label: FORM.confirm,
      value: String(monitor?.confirm ?? 1),
      options: FORM.confirmOptions,
      showWhen: light,
      width: "half",
    },
    {
      kind: "select",
      name: "period",
      label: FORM.period,
      value: editing ? String(monitor.interval) : "86400",
      options: FORM.periodOptions,
      showWhen: { field: "type", in: ["cron"] },
      width: "half",
    },
    {
      kind: "select",
      name: "grace",
      label: FORM.grace,
      value: String(spec.grace_s ?? 1800),
      options: FORM.graceOptions,
      showWhen: { field: "type", in: ["cron"] },
      width: "half",
    },
    {
      kind: "input",
      name: "keyword",
      label: FORM.keyword,
      value: spec.keyword ?? "",
      showWhen: { field: "type", in: ["keyword"] },
      width: "half",
    },
    {
      kind: "select",
      name: "keyword_mode",
      label: FORM.keywordMode,
      // The source leaves this unselected on a new monitor, which the browser resolves to the
      // first option; a controlled `<select>` has to say so (53 §5.1 field 9).
      value: spec.keyword_mode ?? "present",
      options: FORM.keywordModeOptions,
      showWhen: { field: "type", in: ["keyword"] },
      width: "half",
    },
    {
      kind: "select",
      name: "method",
      label: FORM.method,
      value: spec.method ?? "GET",
      options: FORM.methods.map(pair),
      showWhen: web,
      width: "half",
    },
    {
      kind: "input",
      name: "expect_status",
      label: FORM.expectStatus,
      value: spec.expect_status ?? "",
      placeholder: FORM.expectStatusPlaceholder,
      showWhen: web,
      width: "half",
    },
    {
      kind: "textarea",
      name: "headers",
      label: FORM.headers,
      rows: 2,
      placeholder: FORM.headersPlaceholder,
      showWhen: web,
      hint:
        (editing && sealed.length ? FORM.headersKeep(sealed.join(", ")) : "") + FORM.headersHint,
    },
    {
      kind: "input",
      type: "number",
      name: "slow_ms",
      label: FORM.slowMs,
      value: spec.slow_ms ? String(spec.slow_ms) : "",
      placeholder: FORM.slowMsPlaceholder,
      showWhen: light,
      width: "half",
    },
    {
      kind: "input",
      type: "number",
      name: "ssl_warn_days",
      label: FORM.sslWarnDays,
      value: String(spec.ssl_warn_days ?? 14),
      showWhen: { field: "type", in: ["ssl"] },
      width: "half",
    },
    {
      kind: "select",
      name: "record",
      label: FORM.record,
      value: spec.record ?? "A",
      options: FORM.records.map(pair),
      showWhen: { field: "type", in: ["dns"] },
      width: "half",
    },
    {
      kind: "input",
      name: "expect",
      label: FORM.expect,
      value: (spec.expect ?? []).join(", "),
      placeholder: FORM.expectPlaceholder,
      showWhen: { field: "type", in: ["dns"] },
      width: "half",
    },
    {
      kind: "checks",
      name: "regions",
      label: FORM.regions,
      value: monitor?.regions ?? Object.keys(REGIONS),
      options: Object.entries(REGIONS),
      showWhen: light,
    },
    {
      kind: "select",
      name: "policy",
      label: FORM.policy,
      value: monitor?.policy ?? "",
      options: [["", FORM.policyDefault], ...policies.map((p): FieldOption => [p.id, p.name])],
      width: "half",
    },
    {
      kind: "select",
      name: "group",
      label: FORM.group,
      value: monitor?.group ?? "",
      options: [["", FORM.noGroup], ...groups.map((g): FieldOption => [g.id, g.name])],
      width: "half",
    },
    {
      kind: "input",
      name: "tags",
      label: FORM.tags,
      value: (monitor?.tags ?? []).join(", "),
      placeholder: FORM.tagsPlaceholder,
    },
  ];

  return list.filter((f): f is FieldSpec => f !== null);
}

/**
 * 53 §5 — the new/edit dialog, with §5.3's three-state probe in place of the form actions.
 *
 * The form is composed from the kit's own `Field` / `FormFooter` / `useFormErrors` rather than
 * from `Form`, for two reasons the kit cannot express: §5.3 replaces the whole `.fa` row while
 * a probe runs, and the edit dialog's `show:` gates read a **hidden** `type` input that is not
 * one of the rendered fields. See deviations.md 2026-12-25 §52.
 */
export function MonitorForm(props: MonitorFormProps): ReactElement {
  const { monitor, plan, monitors, autoSubmit = false } = props;
  const editing = monitor !== null;
  const api = useApi();
  const router = useRouter();
  const pending = useUi((ui) => ui.pendingMon);
  const fields = fieldsOf(props);

  const [values, setValues] = useState<FormValues>(() => ({
    ...Object.fromEntries(fields.map((spec) => [spec.name, specValue(spec)])),
    // On edit the type arrives as a hidden input, and every `show:` gate reads it.
    type: monitor?.type ?? "http",
  }));
  const { errors, setErrors, focusFirst, formRef } = useFormErrors();

  // 52 §4.2 — the first-run dialog runs its own probe the moment it opens.
  useEffect(() => {
    if (autoSubmit) formRef.current?.requestSubmit();
  }, [autoSubmit, formRef]);

  const finish = useCallback(
    (created: Monitor): void => {
      const first = created.first;
      if (first) toast(TOAST.savedUp(REGIONS[first.region]), "ok");
      else if (created.type === "cron") toast(TOAST.savedCron);
      else toast(TOAST.savedPending);
      closeDlg();
      router.push(monitorHref(created.id));
    },
    [router],
  );

  const create = useCallback(
    (input: MonitorInput): void => {
      if (!api) return;
      void (async () => {
        const result = await api.monitors.create(input);
        if (!result.ok) {
          const fieldErrors = result.error.fields;
          setErrors(fieldErrors ?? { _: result.error.message });
          return;
        }
        consoleStore.setUi({ pendingMon: null });
        finish(result.data);
      })();
    },
    [api, finish, setErrors],
  );

  const probe = useProbeTest({
    onPass: (input) => create(input),
    // 53 §5.3 step 6 — stashed so "Save anyway" can still save what was just rejected.
    onFail: (input) => consoleStore.setUi({ pendingMon: input }),
  });

  const save = useCallback(
    (input: MonitorInput): void => {
      if (!api || monitor === null) return;
      void (async () => {
        // PATCH /v1/monitors/{id} with If-Match: the stored version is the token.
        const result = await api.monitors.update(monitor.id, {
          ...input,
          version: monitor.version,
        });
        if (!result.ok) {
          setErrors(result.error.fields ?? { _: result.error.message });
          return;
        }
        closeDlg();
        toast(TOAST.savedVersion(result.data.version));
      })();
    },
    [api, monitor, setErrors],
  );

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const submitted = readFormValues(event.currentTarget);
    // The address is force-restored from the record: it can never change (§5.6).
    const read = readMonitor(
      monitor === null ? submitted : { ...submitted, target: monitor.target },
      monitor,
      { plan, monitors },
    );
    if (Object.keys(read.errors).length) {
      setErrors(read.errors);
      focusFirst(read.errors);
      return;
    }
    setErrors({});
    if (monitor !== null) {
      save(read.input);
      return;
    }
    // A heartbeat has no address to probe, so it is saved at once (§5.3 step 3).
    if (read.input.type === "cron") {
      create(read.input);
      return;
    }
    probe.start(read.input);
  };

  const saveAnyway = (): void => {
    const input = pending;
    consoleStore.setUi({ pendingMon: null });
    if (input) create(input);
  };

  const change = (name: string, next: FormValue): void => {
    setValues((prev) => ({ ...prev, [name]: next }));
  };

  // 52 §1.20 — `applyShow`: a missing control leaves the field visible.
  const isHidden = (spec: FieldSpec): boolean => {
    if (spec.showWhen === undefined) return false;
    const current = values[spec.showWhen.field];
    return current !== undefined && !spec.showWhen.in.includes(String(current));
  };

  const regionName = (region: RegionId | ""): string => (region ? REGIONS[region] : "");

  return (
    <form
      ref={formRef}
      className="f"
      data-form={editing ? "edit-monitor" : "new-monitor"}
      noValidate
      onSubmit={submit}
    >
      {fields.map((spec) => (
        <Field
          key={spec.name}
          spec={spec}
          value={values[spec.name] ?? specValue(spec)}
          error={errors[spec.name] ?? ""}
          hidden={isHidden(spec)}
          onChange={change}
        />
      ))}
      <input type="hidden" name="id" defaultValue={monitor?.id ?? ""} />
      {editing ? <input type="hidden" name="type" defaultValue={monitor.type} /> : null}
      <p className="errm" data-err="_" role="alert">
        {errors["_"] ?? ""}
      </p>

      {probe.state.phase === "idle" ? (
        <FormFooter submitLabel={editing ? FORM.submitEdit : FORM.submitNew} onCancel={closeDlg} />
      ) : probe.state.phase === "testing" ? (
        <div className="fa">
          <Row as="p">
            <Spinner />
            {PROBE.testing(regionName(probe.state.region))}
          </Row>
        </div>
      ) : (
        <div className="fa">
          <Note as="div" tone="bad" style={{ flex: "1 1 100%" }}>
            <b>{PROBE.failedLead(regionName(probe.state.region), causeWords(probe.state.cause))}</b>{" "}
            {PROBE.failedRest}
          </Note>
          <Button type="submit" kind="btn-f" label={PROBE.testAgain} />
          <Button kind="btn-t" label={PROBE.saveAnyway} onClick={saveAnyway} />
          <Button kind="btn-t" label={PROBE.cancel} onClick={closeDlg} />
        </div>
      )}
    </form>
  );
}

/** 53 §5.7 — `byFile()`. The same guard sits in front of edit, pause and delete. */
export const managedByFile = (): void => {
  toast(TOAST.byFile, "warn");
};

export interface OpenMonitorFormOptions {
  /** 52 §4.2's first-run dialog titles itself "Your first monitor" and opens wide. */
  readonly title?: string;
  readonly wide?: boolean;
  readonly prefill?: MonitorPrefill;
  readonly autoSubmit?: boolean;
}

/**
 * `ACT["new-monitor"]` / `ACT["edit-monitor"]`. The plan, the policies, the groups and the
 * monitor list are read **before** the dialog opens, because the form's defaults depend on
 * `plan().min` and its validation on the current monitor count.
 */
export function openMonitorForm(
  api: UpcauseApi | null,
  role: Role | undefined,
  monitor: Monitor | null,
  options: OpenMonitorFormOptions = {},
): void {
  if (!need(role, "member")) return;
  if (monitor !== null && monitor.managed === "code") {
    managedByFile();
    return;
  }
  if (!api) return;
  void (async () => {
    const [plan, policies, groups, list] = await Promise.all([
      api.plan.current(),
      api.oncall.policies(),
      api.groups.list(),
      api.monitors.list(),
    ]);
    if (!plan.ok || !policies.ok || !groups.ok || !list.ok) return;
    consoleStore.setUi({ pendingMon: null });
    openDlg(
      options.title ?? (monitor === null ? FORM.newTitle : FORM.editTitle(monitor.name)),
      <MonitorForm
        monitor={monitor}
        plan={PLANS[plan.data.plan]}
        policies={policies.data}
        groups={groups.data}
        monitors={list.data.items}
        prefill={options.prefill}
        autoSubmit={options.autoSubmit ?? false}
      />,
      { wide: options.wide ?? false },
    );
  })();
}
