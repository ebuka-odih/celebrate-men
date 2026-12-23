import { CHAPTERS } from "./content";

export const STATUS_LABEL: Record<string, string> = {
  idea: "Idea", scripted: "Scripted", editing: "Editing", scheduled: "Scheduled", posted: "Posted",
  active: "Active", unsubscribed: "Unsubscribed", draft: "Draft", live: "Live",
};

export const ROLE_LABEL: Record<string, string> = { owner: "Owner", editor: "Editor", viewer: "Viewer" };
export const ROLE_HELP: Record<string, string> = {
  owner: "Everything, including the team and subscriber data",
  editor: "Plans content and manages the store",
  viewer: "Can look but not change anything",
};

export const chapterOf = (id: string | null | undefined) => CHAPTERS.find((c) => c.id === id);

export const fmtDay = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London" }) : "No date";

export const fmtDate = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" }) : "";

export const isoDay = (d: Date | string | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export function ago(d: Date | string | null) {
  if (!d) return "Never";
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(d);
}
