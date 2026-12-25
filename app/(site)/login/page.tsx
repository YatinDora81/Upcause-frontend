import type { ReactElement } from "react";
import { AuthAutoOpen } from "@/features/auth";
import HomePage from "../page";

/**
 * `/login` — the marketing page, with the account dialog already on the login pane (§3).
 *
 * Fully static, exactly like `/`: the same server-rendered sections, plus one client component
 * that renders nothing and opens the dialog after mount. Nothing about the route is read during
 * render, so there is no Suspense boundary and no dynamic hole.
 *
 * The page itself is `/`'s, imported rather than reassembled — there is one marketing page, and
 * two copies of its section list would drift apart on the first edit.
 */
export default function LoginPage(): ReactElement {
  return (
    <>
      <HomePage />
      <AuthAutoOpen />
    </>
  );
}
