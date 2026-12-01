import { useQuery } from "@tanstack/react-query";

interface UseGetRemovedMembersProps {
  workspaceId: string;
  enabled?: boolean;
}

type RemovedMemberList = {
  documents: Array<{
    $id: string;
    name: string;
    email: string;
    userId: string;
    role: string;
    deletedAt: string | null;
    blockedFromRejoin: boolean;
  }>;
  total: number;
};

export const useGetRemovedMembers = ({
  workspaceId,
  enabled = true,
}: UseGetRemovedMembersProps) => {
  return useQuery({
    queryKey: ["members", workspaceId, "removed"],
    enabled,
    queryFn: async () => {
      const params = new URLSearchParams({
        workspaceId,
        includeRemoved: "true",
      });
      const response = await fetch(`/api/members?${params.toString()}`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch removed members");
      }

      const body = (await response.json()) as { data: RemovedMemberList };
      return body.data;
    },
  });
};
