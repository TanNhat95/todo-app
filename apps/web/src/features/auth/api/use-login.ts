import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { InferRequestType, InferResponseType } from "hono";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { client } from "@/lib/rpc";
import { safeNextPath } from "@/lib/safe-next-path";

type ResponseType = InferResponseType<typeof client.api.auth.login["$post"]>;
type RequestType = InferRequestType<typeof client.api.auth.login["$post"]>;

export const useLogin = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));

  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async ({ json }) => {
      const response = await client.api.auth.login["$post"]({ json });

      if (!response.ok) {
        throw new Error("Failed to login");
      }

      return await response.json();
    },
    onSuccess: () => {
      toast.success("Logged in");
      queryClient.invalidateQueries({ queryKey: ["current"] });
      // Go straight to boot redirect (`/`) — avoid lingering on sign-in then flashing empty dashboard.
      router.replace(next ?? "/");
      router.refresh();
    },
    onError: () => {
      toast.error("Failed to log in");
    },
  });

  return mutation;
};
