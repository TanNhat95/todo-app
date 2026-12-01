import { redirect } from "next/navigation";

import { getCurrent } from "@/features/auth/queries";

import { WorkspaceIdJoinClient } from "./client";

type JoinPageProps = {
  params: {
    workspaceId: string;
    inviteCode: string;
  };
};

const WorkspaceIdJoinPage = async ({ params }: JoinPageProps) => {
  const user = await getCurrent();
  if (!user) {
    const next = `/workspaces/${params.workspaceId}/join/${params.inviteCode}`;
    redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  }

  return <WorkspaceIdJoinClient />;
};

export default WorkspaceIdJoinPage;
