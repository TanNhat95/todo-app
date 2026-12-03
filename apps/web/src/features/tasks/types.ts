import { Models } from "node-appwrite";

export enum TaskStatus {
  BACKLOG = "BACKLOG",
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  IN_REVIEW = "IN_REVIEW",
  DONE = "DONE"
};

export type Task = Models.Document & {
  name: string;
  status: TaskStatus;
  workspaceId: string;
  assigneeId: string | null;
  projectId: string;
  position: number;
  dueDate: string | null;
  description?: string;
  alarmId?: string | null;
  ruleKey?: string | null;
  severity?: string | null;
  alarmLink?: string | null;
  createdBy?: string | null;
  assignee?: {
    $id: string;
    name: string;
    email?: string;
  };
  project?: {
    $id?: string;
    name?: string;
    imageUrl?: string;
  };
};
