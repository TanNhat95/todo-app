import { redirect } from "next/navigation";

import { getCurrent } from "@/features/auth/queries";
import { ImportWorkspacesForm } from "@/features/workspaces/components/import-workspaces-form";

const WorkspaceImportPage = async () => {
  const user = await getCurrent();
  if (!user) redirect("/sign-in");

  return (
    <div className="w-full lg:max-w-xl">
      <ImportWorkspacesForm />
    </div>
  );
};

export default WorkspaceImportPage;
