import type { ExtractedNote, ProjectSummary } from "./schemas";

export type Member = {
  id: string;
  display_name: string;
  role: "dev" | "lead";
  title: string | null;
  bio: string | null;
  skills: string[];
  github_username: string | null;
  avatar_url: string | null;
  last_seen_at: string;
};

export type Project = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  repo: string | null;
  languages: string[];
  synced_at: string | null;
  summary: ProjectSummary | null;
  summary_at: string | null;
  created_by: string | null;
  created_at: string;
};

export type TaskStatus = "todo" | "active" | "done" | "dropped";

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  project_id: string | null;
  author_id: string;
  assignee_id: string | null;
};

export type Activity = {
  id: string;
  kind: "commit" | "pull" | "issue";
  title: string;
  body: string | null;
  author: string;
  url: string;
  state: string | null;
  happened_at: string;
};

export type Decision = {
  id: string;
  title: string;
  rationale: string | null;
  decided_by: string | null;
  author_id: string | null;
  created_at: string;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  extracted: ExtractedNote | null;
  author_id: string | null;
  created_at: string;
};

export const TASK_COLUMNS =
  "id, title, description, status, due_date, created_at, project_id, author_id, assignee_id";
export const PROJECT_COLUMNS =
  "id, name, description, category, repo, languages, synced_at, summary, summary_at, created_by, created_at";

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "Por hacer",
  active: "En curso",
  done: "Hecho",
  dropped: "Descartado",
};

export const CATEGORIES = ["Trabajo", "Estudios", "Personal", "Cliente", "Experimento"];
