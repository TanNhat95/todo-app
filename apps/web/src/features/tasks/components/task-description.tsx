import { useState } from "react";
import { PencilIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DottedSeparator } from "@/components/dotted-separator";

import { Task } from "../types";
import { useUpdateTask } from "../api/use-update-task";

interface TaskDescriptionProps {
  task: Task;
};

export const TaskDescription = ({ task }: TaskDescriptionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(task.description);

  const { mutate, isPending } = useUpdateTask();

  const handleSave = () => {
    mutate({ 
      json: { description: value },
      param: { taskId: task.$id }
    }, {
      onSuccess: () => {
        setIsEditing(false);
      }
    });
  };

  return (
    <div className="p-4 border rounded-lg">
      <div className="flex items-center justify-between">
        <p className="text-lg font-semibold">Overview</p>
        <Button onClick={() => setIsEditing((prev) => !prev)} size="sm" variant="secondary">
          {isEditing ? (
            <XIcon className="size-4 mr-2" />
          ) : (
            <PencilIcon className="size-4 mr-2" />
          )}
          {isEditing ? "Cancel" : "Edit"}
        </Button>
      </div>
      <DottedSeparator className="my-4" />
      {isEditing ? (
        <div className="flex flex-col gap-y-4">
          <Textarea
            placeholder="Add a description..."
            value={value}
            rows={4}
            onChange={(e) => setValue(e.target.value)}
            disabled={isPending}
          />
          <Button
            size="sm"
            className="w-fit ml-auto"
            onClick={handleSave}
            disabled={isPending}
          >
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      ) : (
        <DescriptionView text={task.description} />
      )}
    </div>
  );
};

function DescriptionView({ text }: { text: string }) {
  const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) {
    return <span className="text-muted-foreground">No description set</span>;
  }

  return (
    <div className="flex flex-col gap-y-3 text-sm leading-relaxed">
      {lines.map((line, index) => {
        const splitAt = line.indexOf(": ");
        const labeled = splitAt > 0 && splitAt <= 24;
        if (!labeled) {
          return (
            <p key={index} className="text-sm">
              {line}
            </p>
          );
        }
        const label = line.slice(0, splitAt);
        const value = line.slice(splitAt + 2);
        const isLink = /^https?:\/\//.test(value);
        return (
          <div key={index} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3">
            <span className="text-muted-foreground">{label}</span>
            {isLink ? (
              <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="break-all text-blue-700 hover:underline"
              >
                {value}
              </a>
            ) : (
              <span className="break-words font-medium">{value}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
