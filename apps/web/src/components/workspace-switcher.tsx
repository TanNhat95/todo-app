"use client";

import { useRouter } from "next/navigation";
import { Loader, PlusIcon } from "lucide-react";
import { RiAddCircleFill } from "react-icons/ri";

import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";
import { useGetWorkspaces } from "@/features/workspaces/api/use-get-workspaces";
import { WorkspaceAvatar } from "@/features/workspaces/components/workspace-avatar";
import { useCreateWorkspaceModal } from "@/features/workspaces/hooks/use-create-workspace-modal";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const WorkspaceSwitcher = () => {
  const workspaceId = useWorkspaceId();
  const router = useRouter();
  const { data: workspaces, isLoading, isError, refetch } = useGetWorkspaces();
  const { open } = useCreateWorkspaceModal();

  const onSelect = (id: string) => {
    router.push(`/workspaces/${id}`);
  };

  const selected = workspaces?.documents.find((w) => w.$id === workspaceId);
  const hasWorkspaces = (workspaces?.documents.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase text-neutral-500">Workspaces</p>
        <RiAddCircleFill
          onClick={open}
          className="size-5 text-neutral-500 cursor-pointer hover:opacity-75 transition"
        />
      </div>

      {isLoading ? (
        <div className="flex h-10 items-center gap-2 rounded-md bg-neutral-200 px-3 text-sm text-muted-foreground">
          <Loader className="size-4 animate-spin" />
          Loading workspaces…
        </div>
      ) : isError ? (
        <EmptyState
          compact
          icon={PlusIcon}
          title="Couldn’t load workspaces"
          description="Check your connection and try again."
          action={
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          }
          className="rounded-md border bg-white py-6"
        />
      ) : !hasWorkspaces ? (
        <EmptyState
          compact
          icon={PlusIcon}
          title="No workspaces yet"
          description="Create a workspace to start tracking tasks."
          action={
            <Button size="sm" onClick={open}>
              Create workspace
            </Button>
          }
          className="rounded-md border bg-white py-6"
        />
      ) : (
        <Select onValueChange={onSelect} value={selected?.$id ?? workspaceId}>
          <SelectTrigger className="w-full bg-neutral-200 font-medium p-1">
            <SelectValue placeholder="No workspace selected">
              {selected ? (
                <div className="flex justify-start items-center gap-3 font-medium">
                  <WorkspaceAvatar name={selected.name} image={selected.imageUrl} />
                  <span className="truncate">{selected.name}</span>
                </div>
              ) : (
                <span className="text-muted-foreground">Unknown workspace</span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {workspaces?.documents.map((workspace) => (
              <SelectItem key={workspace.$id} value={workspace.$id}>
                <div className="flex justify-start items-center gap-3 font-medium">
                  <WorkspaceAvatar name={workspace.name} image={workspace.imageUrl} />
                  <span className="truncate">{workspace.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
};
