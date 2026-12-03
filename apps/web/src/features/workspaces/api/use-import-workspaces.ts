import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export type ImportPreviewRow = {
  row: number;
  workspaceName: string;
  siteId: string;
  unitId?: string;
  memberEmails: string[];
  defaultAssigneeEmail?: string;
  slaDays?: number;
  status: "willCreate" | "alreadyExists" | "error";
  messages: string[];
  existingWorkspaceId?: string;
};

export type ImportPreview = {
  rows: ImportPreviewRow[];
  willCreate: number;
  alreadyExists: number;
  errors: number;
};

export type ImportResult = {
  created: number;
  skippedExisting: number;
  membersAdded: number;
  errors: Array<{ row: number; message: string }>;
  workspaces: Array<{ $id: string; name: string; siteId: string | null }>;
};

function importErrorMessage(error: unknown, fallback: string) {
  if (error instanceof TypeError && /fetch/i.test(error.message)) {
    return "Network error talking to the API proxy. Retry, or hard-refresh the page.";
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

async function postImport(path: "preview" | "commit", file: File) {
  const form = new FormData();
  form.append("file", file);
  const url =
    path === "preview"
      ? "/api/workspaces/import/preview"
      : "/api/workspaces/import";

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      body: form,
      credentials: "include",
    });
  } catch (error) {
    throw new Error(importErrorMessage(error, "Import request failed"));
  }

  // Nest POST defaults to 201; treat any 2xx as success.
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(
      err?.message || err?.error || `Import request failed (${response.status})`,
    );
  }

  const json = await response.json().catch(() => null);
  if (!json || typeof json !== "object" || !("data" in json)) {
    throw new Error("Import API returned an unexpected response body");
  }
  return json as { data: unknown };
}

export const usePreviewWorkspaceImport = () =>
  useMutation({
    mutationFn: async (file: File) => {
      const json = await postImport("preview", file);
      return json.data as ImportPreview;
    },
    onError: (error: Error) => {
      toast.error(importErrorMessage(error, "Preview failed"));
    },
  });

export const useImportWorkspaces = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const json = await postImport("commit", file);
      return json.data as ImportResult;
    },
    onSuccess: (data) => {
      toast.success(
        `Import done: ${data.created} created, ${data.skippedExisting} skipped (already exist), ${data.membersAdded} members`,
      );
      if (data.errors.length) {
        toast.message(`${data.errors.length} row note(s)`, {
          description: data.errors
            .slice(0, 3)
            .map((e) => `Row ${e.row}: ${e.message}`)
            .join("\n"),
        });
      }
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
    onError: (error: Error) => {
      toast.error(importErrorMessage(error, "Import failed"));
    },
  });
};
