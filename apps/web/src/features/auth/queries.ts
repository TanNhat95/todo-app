import { createSessionClient } from "@/lib/appwrite";
import { DEMO_MODE } from "@/lib/demo/constants";
import { nestServerFetch } from "@/lib/nest-server";

export const getCurrent = async () => {
  try {
    if (!DEMO_MODE) {
      const response = await nestServerFetch("/api/auth/current");
      if (!response.ok) {
        return null;
      }
      const json = (await response.json()) as { data?: unknown };
      return json.data ?? null;
    }

    const { account } = await createSessionClient();
    return await account.get();
  } catch {
    return null;
  }
};
