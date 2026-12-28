// Iconos por tipo de elemento (Octicons, los de GitHub, licencia MIT).
import {
  BriefcaseIcon,
  GitCommitIcon,
  GitMergeIcon,
  GitPullRequestClosedIcon,
  GitPullRequestIcon,
  HeartIcon,
  IssueClosedIcon,
  IssueDraftIcon,
  IssueOpenedIcon,
  LightBulbIcon,
  MortarBoardIcon,
  NoteIcon,
  OrganizationIcon,
  SkipIcon,
} from "@primer/octicons-react";
import type { TaskStatus } from "@/lib/types";

const OPEN = "shrink-0 text-emerald-600 dark:text-emerald-400";
const DONE = "shrink-0 text-violet-600 dark:text-violet-400";
const MUTED = "shrink-0 text-muted";

export function TaskIcon({ status }: { status: TaskStatus }) {
  if (status === "active") return <IssueOpenedIcon className={OPEN} />;
  if (status === "done") return <IssueClosedIcon className={DONE} />;
  if (status === "dropped") return <SkipIcon className={MUTED} />;
  return <IssueDraftIcon className={MUTED} />;
}

export type Kind = "task" | "commit" | "pull" | "issue" | "decision" | "note";

export function KindIcon({ kind, state }: { kind: Kind; state?: string | null }) {
  if (kind === "pull") {
    if (state === "merged") return <GitMergeIcon className={DONE} />;
    if (state === "closed") return <GitPullRequestClosedIcon className="shrink-0 text-red-600 dark:text-red-400" />;
    return <GitPullRequestIcon className={OPEN} />;
  }
  if (kind === "issue") return state === "closed" ? <IssueClosedIcon className={DONE} /> : <IssueOpenedIcon className={OPEN} />;
  if (kind === "decision") return <LightBulbIcon className="shrink-0 text-amber-600 dark:text-amber-400" />;
  if (kind === "note") return <NoteIcon className={MUTED} />;
  if (kind === "task") return <IssueOpenedIcon className={OPEN} />;
  return <GitCommitIcon className={MUTED} />;
}

export function TeamIcon({ kind }: { kind: string }) {
  if (/estudi/i.test(kind)) return <MortarBoardIcon className={MUTED} />;
  if (/trabajo/i.test(kind)) return <BriefcaseIcon className={MUTED} />;
  if (/amig/i.test(kind)) return <HeartIcon className={MUTED} />;
  return <OrganizationIcon className={MUTED} />;
}

const LANGUAGE_COLOR: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572a5", Dart: "#00b4ab", Kotlin: "#a97bff",
  Java: "#b07219", HTML: "#e34c26", CSS: "#663399", PHP: "#4f5d95", "C#": "#178600", Go: "#00add8", Shell: "#89e051",
};

export function Languages({ names }: { names: string[] }) {
  return names.map((name) => (
    <span key={name} className="inline-flex items-center gap-1">
      <span aria-hidden className="size-2.5 rounded-full" style={{ background: LANGUAGE_COLOR[name] ?? "#8b949e" }} />
      {name}
    </span>
  ));
}
