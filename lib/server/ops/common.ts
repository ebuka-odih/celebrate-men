import "server-only";
import { z } from "zod";
import { OpError } from "@/lib/server/form";

/*
  lib/server/ops holds the rules for changing site data. The dashboard's server actions and
  Claude's MCP tools (lib/server/mcp.ts) both call these, so validation, permissions and the
  activity log are the same whichever way a change is made.
*/

export const checkId = (id: string, what: string) => {
  if (!z.uuid().safeParse(id).success) throw new OpError(`That ${what} no longer exists.`);
  return id;
};

export const gone = (what: string) => new OpError(`That ${what} no longer exists.`);

/** A normal web link. Refuses javascript:, data: and the like, because these end up on the website. */
export const webUrl = (message: string) => z.url({ protocol: /^https?$/, error: message });
