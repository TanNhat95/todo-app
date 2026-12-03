import { differenceInDays, format, isValid } from "date-fns";

import { cn } from "@/lib/utils";

interface TaskDateProps {
  value: string | null | undefined;
  className?: string;
}

function parseDue(value: string | null | undefined): Date | null {
  if (value == null || value === "") return null;
  const d = new Date(value);
  // Guard epoch / invalid — `new Date(null)` is 1970 and showed "~57 years"
  if (!isValid(d) || d.getTime() <= 0) return null;
  return d;
}

export const TaskDate = ({ value, className }: TaskDateProps) => {
  const endDate = parseDue(value);
  if (!endDate) {
    return (
      <div className="text-muted-foreground">
        <span className={cn("truncate", className)}>No due date</span>
      </div>
    );
  }

  const today = new Date();
  const diffInDays = differenceInDays(endDate, today);

  let textColor = "text-muted-foreground";
  if (diffInDays <= 3) {
    textColor = "text-red-500";
  } else if (diffInDays <= 7) {
    textColor = "text-orange-500";
  } else if (diffInDays <= 14) {
    textColor = "text-yellow-500";
  }

  return (
    <div className={textColor}>
      <span className={cn("truncate", className)}>
        {format(endDate, "PPP")}
      </span>
    </div>
  );
};
