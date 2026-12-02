import { useMutation, useQueryClient } from "@tanstack/react-query";

/** Full logout: clear Todo cookie via BFF then end Keycloak SSO session. */
export const useLogout = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation<void, Error>({
    mutationFn: async () => {
      queryClient.clear();
      window.location.assign("/api/auth/oidc/logout");
    },
  });

  return mutation;
};
