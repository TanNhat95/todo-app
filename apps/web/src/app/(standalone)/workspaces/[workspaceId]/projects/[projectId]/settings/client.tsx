"use client";

import { useCurrentMember } from "@/features/members/hooks/use-current-member";
import { useGetProject } from "@/features/projects/api/use-get-project";
import { useProjectId } from "@/features/projects/hooks/use-project-id";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";
import { EditProjectForm } from "@/features/projects/components/edit-project-form";

import { PageLoader } from "@/components/page-loader";
import { PageError } from "@/components/page-error";

export const ProjectIdSettingsClient = () => {
  const projectId = useProjectId();
  const workspaceId = useWorkspaceId();
  const { data: initialValues, isLoading } = useGetProject({ projectId });
  const { isAdmin, isLoading: isLoadingMember } = useCurrentMember(workspaceId);

  if (isLoading || isLoadingMember) {
    return <PageLoader />
  }

  if (!initialValues) {
    return <PageError message="Project not found" />
  }

  if (!isAdmin) {
    return <PageError message="Only workspace admins can manage project settings" />
  }

  return (
    <div className="w-full lg:max-w-xl">
      <EditProjectForm initialValues={initialValues} />
    </div>
  )
};
