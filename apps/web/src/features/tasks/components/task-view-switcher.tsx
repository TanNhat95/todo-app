"use client";

import { useCallback } from "react";
import { useQueryState } from "nuqs";
import { Loader, ListTodo, PlusIcon, RefreshCw } from "lucide-react";

import { useProjectId } from "@/features/projects/hooks/use-project-id";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { DottedSeparator } from "@/components/dotted-separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { DataFilters } from "./data-filters";

import { columns } from "./columns";
import { DataTable } from "./data-table";
import { DataKanban } from "./data-kanban";
import { DataCalendar } from "./data-calendar";

import { TaskStatus } from "../types";
import { useGetTasks } from "../api/use-get-tasks";
import { useTaskFilters } from "../hooks/use-task-filters";
import { useCreateTaskModal } from "../hooks/use-create-task-modal";
import { useBulkUpdateTasks } from "../api/use-bulk-update-tasks";

interface TaskViewSwitcherProps {
  hideProjectFilter?: boolean;
};

export const TaskViewSwitcher = ({ hideProjectFilter }: TaskViewSwitcherProps) => {
  const [{
    status,
    assigneeId,
    projectId,
    dueDate
  }] = useTaskFilters();
  const [view, setView] = useQueryState("task-view", {
    defaultValue: "table",
  });

  const workspaceId = useWorkspaceId();
  const paramProjectId = useProjectId();
  const { open } = useCreateTaskModal();

  const { mutate: bulkUpdate } = useBulkUpdateTasks();

  const {
    data: tasks,
    isLoading: isLoadingTasks,
    isError: isTasksError,
    refetch,
    isRefetching,
  } = useGetTasks({
    workspaceId,
    projectId: paramProjectId || projectId,
    assigneeId,
    status,
    dueDate,
  });

  const onKanbanChange = useCallback((
    tasks: { $id: string; status: TaskStatus; position: number }[]
  ) => {
    bulkUpdate({
      json: { tasks },
    });
  }, [bulkUpdate]);

  const documents = tasks?.documents ?? [];
  const hasFilters = Boolean(status || assigneeId || projectId || dueDate);
  const emptyTitle = hasFilters ? "No tasks match these filters" : "No tasks yet";
  const emptyDescription = hasFilters
    ? "Clear filters or create a new task."
    : "Create a task to populate this view.";

  return (
    <Tabs
      defaultValue={view}
      onValueChange={setView}
      className="flex-1 w-full border rounded-lg"
    >
      <div className="h-full flex flex-col overflow-auto p-4">
        <div className="flex flex-col gap-y-2 lg:flex-row justify-between items-center">
          <TabsList className="w-full lg:w-auto">
            <TabsTrigger
              className="h-8 w-full lg:w-auto"
              value="table"
            >
              Table
            </TabsTrigger>
            <TabsTrigger
              className="h-8 w-full lg:w-auto"
              value="kanban"
            >
              Kanban
            </TabsTrigger>
            <TabsTrigger
              className="h-8 w-full lg:w-auto"
              value="calendar"
            >
              Calendar
            </TabsTrigger>
          </TabsList>
          <Button
            onClick={open}
            size="sm"
            className="w-full lg:w-auto"
          >
            <PlusIcon className="size-4 mr-2" />
            New
          </Button>
        </div>
        <DottedSeparator className="my-4" />
          <DataFilters hideProjectFilter={hideProjectFilter} />
        <DottedSeparator className="my-4" />
        {isLoadingTasks ? (
          <div className="w-full border rounded-lg h-[200px] flex flex-col items-center justify-center gap-2">
            <Loader className="size-5 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading tasks…</p>
          </div>
        ) : isTasksError ? (
          <EmptyState
            icon={RefreshCw}
            title="Couldn’t load tasks"
            description="The API did not return task rows. Retry, or confirm you’re in the right workspace."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => refetch()}
                disabled={isRefetching}
              >
                {isRefetching ? (
                  <Loader className="size-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="size-4 mr-2" />
                )}
                Retry
              </Button>
            }
            className="border rounded-lg bg-muted/30"
          />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={ListTodo}
            title={emptyTitle}
            description={emptyDescription}
            action={
              <Button size="sm" onClick={open}>
                <PlusIcon className="size-4 mr-2" />
                New task
              </Button>
            }
            className="border rounded-lg bg-muted/30"
          />
        ) : (
          <>
            <TabsContent value="table" className="mt-0">
              <DataTable columns={columns} data={documents} />
            </TabsContent>
            <TabsContent value="kanban" className="mt-0">
              <DataKanban onChange={onKanbanChange} data={documents} />
            </TabsContent>
            <TabsContent value="calendar" className="mt-0 h-full pb-4">
              <DataCalendar data={documents} />
            </TabsContent>
          </>
        )}
      </div>
    </Tabs>
  );
};
