import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const useRestoreMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ memberId }: { memberId: string }) => {
      const response = await fetch(`/api/members/${memberId}/restore`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to restore member");
      }

      return response.json();
    },
    onSuccess: () => {
      toast.success("Member restored");
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
    onError: () => {
      toast.error("Failed to restore member");
    },
  });
};
