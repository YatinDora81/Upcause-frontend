/** `#escalation` — the policy, and ten seconds of it run again (§6.5). */
export { EscalationSection } from "./EscalationSection";
export { EscalationSim } from "./EscalationSim";
export {
  ESCALATION_COPY,
  SIM_NODES,
  SENT,
  STEP,
  END,
  SPEED,
  SNAPSHOT_T,
  clock,
  cost,
  spent,
  wireFill,
  nodeView,
  ackVerdict,
  timeoutVerdict,
  type SimNode,
  type NodeView,
} from "./escalation.data";
export { SIM_NODE, SIM_CARD, SIM_BAR, SIM_NODE_ICON, SIM_IDS, type SimNodeState } from "./sim-classes";
