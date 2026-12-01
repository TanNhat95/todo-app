import { useCurrent } from "@/features/auth/api/use-current";
import { useGetMembers } from "@/features/members/api/use-get-members";
import { MemberRole } from "@/features/members/types";

export const useCurrentMember = (workspaceId: string) => {
  const { data: user, isLoading: isLoadingUser } = useCurrent();
  const { data: members, isLoading: isLoadingMembers } = useGetMembers({
    workspaceId,
  });

  const member = members?.documents.find(
    (item) => item.userId === user?.$id,
  );

  return {
    data: member,
    isLoading: isLoadingUser || isLoadingMembers,
    isAdmin: member?.role === MemberRole.ADMIN,
  };
};
