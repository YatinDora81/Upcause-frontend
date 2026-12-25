"use client";

import type { FormEvent, ReactElement } from "react";
import { Button, Tile } from "@/components/kit";
import {
  Field,
  FormFooter,
  IconButton,
  Row,
  useFormErrors,
  type FieldSpec,
  type FormErrorMap,
} from "@/features/console/kit";
import type { Policy, PolicyInput, Role, TargetGroup } from "@/lib/api/contracts";
import { consoleStore } from "@/lib/store/consoleStore";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useUi } from "@/lib/store/useConsole";
import {
  ONCALL_COPY,
  REPEAT_OPTIONS,
  stepLabel,
  waitLabel,
  whoOptions,
  type OncallLists,
} from "./oncall.copy";
import {
  PERSONAL_CHANNELS,
  addStep,
  addTarget,
  addWarningRoute,
  draftOf,
  firstTarget,
  hasWarningRoute,
  newDraft,
  removeStep,
  removeTarget,
  setDefault,
  setName,
  setRepeat,
  setTargetWho,
  setWait,
  stepNumbers,
  submittable,
  toggleChannel,
} from "./policy-draft";

const NONE: FormErrorMap = {};

const NAME_FIELD: FieldSpec = {
  kind: "input",
  name: "name",
  label: ONCALL_COPY.editor.name,
  width: "half",
};

const REPEAT_FIELD: FieldSpec = {
  kind: "select",
  name: "repeat",
  label: ONCALL_COPY.editor.repeat,
  options: REPEAT_OPTIONS,
  width: "half",
};

export interface PolicyEditorProps {
  readonly lists: OncallLists;
  /** `db.me` — the fallback target when the team has no schedule. */
  readonly me: string;
}

/**
 * 54 §10.3 — the escalation policy editor.
 *
 * The draft lives in `ui.draft`, so every step/target control writes one pure transform and the
 * dialog re-renders from the store. The source re-opened the whole dialog with `keep = true`
 * after reading the live DOM back; controlled inputs make both halves of that unnecessary.
 */
export function PolicyEditor({ lists, me }: PolicyEditorProps): ReactElement | null {
  const api = useApi();
  const draft = useUi((ui) => ui.draft);
  const { errors, setErrors, focusFirst, formRef } = useFormErrors();

  if (!draft) return null;

  const who = whoOptions(lists);
  const numbers = stepNumbers(draft.steps);
  const target = (): TargetGroup => firstTarget(lists.schedules[0]?.id, me);
  const set = (next: PolicyInput): void => consoleStore.setUi({ draft: next });

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!api) return;
    void (async () => {
      const result = await api.oncall.putPolicy(submittable(draft));
      if (!result.ok) {
        const failed = result.error.fields ?? { _: result.error.message };
        setErrors(failed);
        focusFirst(failed);
        return;
      }
      setErrors(NONE);
      consoleStore.setUi({ draft: null });
      closeDlg();
      toast(ONCALL_COPY.editor.saved, "ok");
    })();
  };

  return (
    <form ref={formRef} className="f" data-form="policy" noValidate onSubmit={submit}>
      <Field
        spec={NAME_FIELD}
        value={draft.name}
        error={errors["name"] ?? ""}
        onChange={(_name, value) => set(setName(draft, String(value)))}
      />
      <Field
        spec={REPEAT_FIELD}
        value={String(draft.repeat)}
        error={errors["repeat"] ?? ""}
        onChange={(_name, value) => set(setRepeat(draft, Number(value)))}
      />
      <label className="ck">
        <input
          type="checkbox"
          name="default"
          checked={draft.default}
          onChange={(event) => set(setDefault(draft, event.target.checked))}
        />
        {ONCALL_COPY.editor.useDefault}
      </label>

      <ol className="ed">
        {draft.steps.map((step, i) => {
          const warning = step.sev === "warning";
          const n = numbers[i] ?? 0;
          return (
            <Tile as="li" key={i}>
              <div className="row sb">
                <b>{warning ? ONCALL_COPY.editor.warningRoute : stepLabel(n)}</b>
                {warning ? (
                  <span className="lab">{ONCALL_COPY.editor.warningNote}</span>
                ) : (
                  <label className="row lab">
                    {ONCALL_COPY.editor.thenWait}{" "}
                    <input
                      className="in sm"
                      type="number"
                      min={0}
                      max={1440}
                      name={`w${i}`}
                      value={String(step.wait / 60)}
                      aria-label={waitLabel(n)}
                      onChange={(event) => set(setWait(draft, i, Number(event.target.value)))}
                    />
                    {ONCALL_COPY.editor.min}
                  </label>
                )}
                <Button
                  small
                  label={ONCALL_COPY.editor.remove}
                  onClick={() => set(removeStep(draft, i))}
                />
              </div>

              {step.targets.map((g, j) => (
                <div className="ed-t" key={j}>
                  <select
                    className="in"
                    name={`who${i}_${j}`}
                    aria-label={ONCALL_COPY.editor.whoToTell}
                    value={`${g.kind}:${g.id}`}
                    onChange={(event) => set(setTargetWho(draft, i, j, event.target.value))}
                  >
                    {who.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  {/* 54 §10.3 — the boolean `hidden` attribute; `div.checks[hidden]` is the hook. */}
                  <div className="checks" hidden={g.kind === "integration"}>
                    {PERSONAL_CHANNELS.map((c) => (
                      <label className="ck" key={c}>
                        <input
                          type="checkbox"
                          name={`ch${i}_${j}`}
                          value={c}
                          checked={(g.channels ?? []).includes(c)}
                          onChange={(event) =>
                            set(toggleChannel(draft, i, j, c, event.target.checked))
                          }
                        />
                        {/* The raw lowercase channel key, unlike the capitalised read-only chips. */}
                        {c}
                      </label>
                    ))}
                  </div>
                  <IconButton
                    variant="close"
                    icon="x"
                    label={ONCALL_COPY.editor.removeTarget}
                    onClick={() => set(removeTarget(draft, i, j))}
                  />
                </div>
              ))}

              <div>
                <Button
                  small
                  icon="plus"
                  label={ONCALL_COPY.editor.addSomeone}
                  onClick={() => set(addTarget(draft, i, target()))}
                />
              </div>
            </Tile>
          );
        })}
      </ol>

      <Row>
        <Button
          small
          icon="plus"
          label={ONCALL_COPY.editor.addStep}
          onClick={() => set(addStep(draft, target()))}
        />
        {hasWarningRoute(draft) ? null : (
          <Button
            small
            label={ONCALL_COPY.editor.addWarning}
            onClick={() => set(addWarningRoute(draft, target()))}
          />
        )}
      </Row>

      <p className="errm" data-err="_" role="alert">
        {errors["_"] ?? ""}
      </p>
      <FormFooter submitLabel={ONCALL_COPY.editor.save} onCancel={closeDlg} />
    </form>
  );
}

/** `ACT["new-policy"]` — member only. */
export function openNewPolicy(role: Role | undefined, lists: OncallLists, me: string): void {
  if (!need(role, "member")) return;
  consoleStore.setUi({ draft: newDraft(firstTarget(lists.schedules[0]?.id, me)) });
  openDlg(ONCALL_COPY.editor.titleNew, <PolicyEditor lists={lists} me={me} />, { wide: true });
}

/** `ACT["edit-policy"]` — deliberately NOT role-gated; only the button is hidden (54 §10.3). */
export function openEditPolicy(policy: Policy, lists: OncallLists, me: string): void {
  consoleStore.setUi({ draft: draftOf(policy) });
  openDlg(ONCALL_COPY.editor.titleEdit, <PolicyEditor lists={lists} me={me} />, { wide: true });
}
