import { PencilIcon } from "lucide-react";

import { MemberAvatar } from "@/features/members/components/member-avatar";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { snakeCaseToTitleCase } from "@/lib/utils";
import { DottedSeparator } from "@/components/dotted-separator";

import { TaskDate } from "./task-date";
import { OverviewProperty } from "./overview-property";

import { Task } from "../types";
import { useEditTaskModal } from "../hooks/use-edit-task-modal";

interface TaskOverviewProps {
  task: Task;
};

export const TaskOverview = ({
  task
}: TaskOverviewProps) => {
  const { open } = useEditTaskModal();

  return (
    <div className="flex flex-col gap-y-4 col-span-1">
      <div className="bg-muted rounded-lg p-4">
        <div className="flex items-center justify-between">
          <p className="text-lg font-semibold">Overview</p>
          <Button onClick={() => open(task.$id)} size="sm" variant="secondary">
            <PencilIcon className="size-4 mr-2" />
            Edit
          </Button>
        </div>
        <DottedSeparator className="my-4" />
        <div className="flex flex-col gap-y-4">
          <OverviewProperty label="Assignee">
            <MemberAvatar
              name={task.assignee?.name ?? "Unassigned"}
              className="size-6"
            />
            <p className="text-sm font-medium">{task.assignee?.name ?? "Unassigned"}</p>
          </OverviewProperty>
          <OverviewProperty label="Due Date">
            <TaskDate value={task.dueDate} className="text-sm font-medium" />
          </OverviewProperty>
          <OverviewProperty label="Status">
            <Badge variant={task.status}>
              {snakeCaseToTitleCase(task.status)}
            </Badge>
          </OverviewProperty>
          {task.ruleKey ? (
            <OverviewProperty label="Alarm rule">
              <p className="text-sm font-medium font-mono">{task.ruleKey}</p>
            </OverviewProperty>
          ) : null}
          {task.alarmLink ? (
            <OverviewProperty label="Alarm link">
              <a
                href={task.alarmLink}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-blue-600 hover:underline truncate max-w-[220px]"
              >
                Open in Dashboard
              </a>
            </OverviewProperty>
          ) : null}
        </div>
      </div>
    </div>
  );
};
