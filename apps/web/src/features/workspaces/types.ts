import { Models } from "node-appwrite";

export type Workspace = Models.Document & {
  name: string;
  imageUrl: string;
  inviteCode: string;
  userId: string;
  siteId?: string | null;
  unitId?: string | null;
  defaultAssigneeId?: string | null;
  /** Contract SLA days for alarm due dates (startedAt + slaDays). */
  slaDays?: number | null;
};
