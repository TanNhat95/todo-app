import { Query } from "node-appwrite";

import { DATABASE_ID, MEMBERS_ID, WORKSPACES_ID } from "@/config";
import { createSessionClient } from "@/lib/appwrite";
import { DEMO_MODE } from "@/lib/demo/constants";
import { nestServerFetch } from "@/lib/nest-server";

export const getWorkspaces = async () => {
  if (!DEMO_MODE) {
    const response = await nestServerFetch("/api/workspaces");
    if (!response.ok) {
      return { documents: [], total: 0 };
    }
    const json = (await response.json()) as {
      data?: { documents: unknown[]; total: number };
    };
    return json.data ?? { documents: [], total: 0 };
  }

  const { databases, account } = await createSessionClient();

  const user = await account.get();

  const members = await databases.listDocuments(DATABASE_ID, MEMBERS_ID, [
    Query.equal("userId", user.$id),
  ]);

  if (members.total === 0) {
    return { documents: [], total: 0 };
  }

  const workspaceIds = members.documents.map((member) => member.workspaceId);

  const workspaces = await databases.listDocuments(DATABASE_ID, WORKSPACES_ID, [
    Query.orderDesc("$createdAt"),
    Query.contains("$id", workspaceIds),
  ]);

  return workspaces;
};
