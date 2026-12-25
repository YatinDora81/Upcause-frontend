import type { ReactElement } from "react";
import { Box, Chip, Icon, Tile } from "@/components/kit";
import { CLS, ROLES_CARD, TEAM } from "./platform.data";

/**
 * 23 §1.6 — bento card 6, `.bc.b5.box`: four people and the role each one holds.
 *
 * Server markup; the list is `aria-hidden` because the prose under it already names the four
 * roles, and the initials are a picture of a team, not a team.
 */
export function RolesCard(): ReactElement {
  return (
    <Box as="article" className="bc b5">
      <div className="bc-v" aria-hidden="true">
        <Tile as="ul" className="pan team">
          {TEAM.map((member) => (
            <li key={member.name}>
              <span className={CLS.who}>{member.initials}</span>
              <b>{member.name}</b>
              <Chip label={member.role} />
            </li>
          ))}
        </Tile>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={ROLES_CARD.icon} />
          {ROLES_CARD.title}
        </h3>
        <p>{ROLES_CARD.body}</p>
      </div>
    </Box>
  );
}
