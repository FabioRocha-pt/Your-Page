import { currentUserId } from "@/lib/session";
import { SiteNav } from "./chrome";

/**
 * Server wrapper so every page can render the nav in the right state
 * without each one having to look the session up itself.
 */
export async function Nav() {
  const id = await currentUserId();
  return <SiteNav signedIn={Boolean(id)} />;
}
