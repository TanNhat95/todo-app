import { useMutation, useQueryClient } from "@tanstack/react-query";

type LogoutMode = "local" | "everywhere";

/** Local: this app only. Everywhere: also end Keycloak SSO. */
export const useLogout = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<void, Error, LogoutMode | void>({
    mutationFn: async (mode) => {
      queryClient.clear();
      const path =
        mode === "everywhere"
          ? "/api/auth/oidc/logout/everywhere"
          : "/api/auth/oidc/logout";
      window.location.assign(path);
    },
  });

  return mutation;
};
