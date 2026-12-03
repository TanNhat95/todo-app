"use client";

import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface DatePickerProps {
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  className?: string;
  placeholder?: string;
  /** Show Clear when a date is selected (default true). */
  clearable?: boolean;
}

export const DatePicker = ({
  value,
  onChange,
  className,
  placeholder = "Select date",
  clearable = true,
}: DatePickerProps) => {
  const [open, setOpen] = React.useState(false);
  const today = new Date();

  const selectDay = (date: Date | undefined) => {
    onChange(date);
    if (date) setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="lg"
          className={cn(
            "w-full justify-start text-left font-normal px-3",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
          <span className="truncate">
            {value ? format(value, "PPP") : placeholder}
          </span>
          {clearable && value ? (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear due date"
              className="ml-auto inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange(undefined);
                }
              }}
            >
              <XIcon className="size-3.5" />
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(date) => selectDay(date)}
          initialFocus
          today={today}
          classNames={{
            // Match Calendar view “Today” cell: blue circle (see data-calendar.css .rbc-today)
            day_today:
              "bg-blue-600 text-white hover:bg-blue-600 hover:text-white focus:bg-blue-600 focus:text-white font-semibold rounded-full",
          }}
        />
        <div className="flex items-center justify-between gap-2 border-t p-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-8"
            title={`Jump to ${format(today, "MMM d, yyyy")}`}
            onClick={() => {
              const day = new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate(),
              );
              selectDay(day);
            }}
          >
            Today · {format(today, "MMM d")}
          </Button>
          {clearable ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              disabled={!value}
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
};
