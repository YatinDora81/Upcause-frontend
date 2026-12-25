"use client";

import type { ReactElement } from "react";
import { Segmented } from "@/features/console/kit";
import type { Group, MonitorType } from "@/lib/api/contracts";
import { TYPES } from "@/lib/constants/domain";
import { FILTER_BAR, LIST, STATUS_FILTERS, type StatusFilter } from "./monitors.copy";

export interface MonitorsToolbarProps {
  readonly query: string;
  readonly status: StatusFilter;
  readonly type: "all" | MonitorType;
  readonly group: "all" | string;
  readonly groups: readonly Group[];
  readonly onQuery: (value: string) => void;
  readonly onStatus: (value: StatusFilter) => void;
  readonly onType: (value: "all" | MonitorType) => void;
  readonly onGroup: (value: "all" | string) => void;
}

const isType = (value: string): value is MonitorType => Object.hasOwn(TYPES, value);

/**
 * 53 §4.3 — search, status, type and group, in that DOM order.
 *
 * §4.4: the source re-rendered only `#mlist` on every keystroke so the caret survived. Here the
 * input is controlled and keeps its element identity across renders, which is the same
 * guarantee without the partial write.
 */
export function MonitorsToolbar({
  query,
  status,
  type,
  group,
  groups,
  onQuery,
  onStatus,
  onType,
  onGroup,
}: MonitorsToolbarProps): ReactElement {
  return (
    <div className={FILTER_BAR}>
      <input
        className="in q"
        type="search"
        placeholder={LIST.searchPlaceholder}
        aria-label={LIST.searchLabel}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      <Segmented<StatusFilter> value={status} options={STATUS_FILTERS} onChange={onStatus} />
      <select
        className="in sel"
        aria-label={LIST.typeLabel}
        value={type}
        onChange={(event) => {
          const next = event.target.value;
          onType(isType(next) ? next : "all");
        }}
      >
        <option value="all">{LIST.everyType}</option>
        {Object.entries(TYPES).map(([key, labels]) => (
          <option key={key} value={key}>
            {labels[1]}
          </option>
        ))}
      </select>
      <select
        className="in sel"
        aria-label={LIST.groupLabel}
        value={group}
        onChange={(event) => onGroup(event.target.value)}
      >
        <option value="all">{LIST.everyGroup}</option>
        {groups.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
    </div>
  );
}
