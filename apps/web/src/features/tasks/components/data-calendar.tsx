"use client";

import { useMemo, useState } from "react";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
  format,
  getDay,
  parse,
  startOfWeek,
  addMonths,
  subMonths,
  setMonth,
  setYear,
} from "date-fns";
import { enUS } from "date-fns/locale";
import { Calendar, dateFnsLocalizer } from "react-big-calendar";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { EventCard } from "./event-card";

import { Task } from "../types";

import "react-big-calendar/lib/css/react-big-calendar.css";
import "./data-calendar.css";

const locales = {
  "en-US": enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, month) => ({
  value: String(month),
  label: format(new Date(2020, month, 1), "MMMM"),
}));

interface DataCalendarProps {
  data: Task[];
}

interface CustomToolbarProps {
  date: Date;
  onNavigate: (action: "PREV" | "NEXT" | "TODAY") => void;
  onMonthChange: (month: number) => void;
  onYearChange: (year: number) => void;
  yearOptions: number[];
}

const CustomToolbar = ({
  date,
  onNavigate,
  onMonthChange,
  onYearChange,
  yearOptions,
}: CustomToolbarProps) => {
  return (
    <div className="mb-4 flex w-full flex-wrap items-center justify-center gap-2 lg:justify-start">
      <Button
        onClick={() => onNavigate("PREV")}
        variant="secondary"
        size="icon"
        aria-label="Previous month"
      >
        <ChevronLeftIcon className="size-4" />
      </Button>

      <div className="flex items-center gap-2">
        <CalendarIcon className="size-4 text-muted-foreground" />
        <Select
          value={String(date.getMonth())}
          onValueChange={(value) => onMonthChange(Number(value))}
        >
          <SelectTrigger className="h-8 w-[140px] shadow-none">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            {MONTH_OPTIONS.map((month) => (
              <SelectItem key={month.value} value={month.value}>
                {month.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={String(date.getFullYear())}
          onValueChange={(value) => onYearChange(Number(value))}
        >
          <SelectTrigger className="h-8 w-[100px] shadow-none">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            {yearOptions.map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        onClick={() => onNavigate("NEXT")}
        variant="secondary"
        size="icon"
        aria-label="Next month"
      >
        <ChevronRightIcon className="size-4" />
      </Button>

      <Button
        onClick={() => onNavigate("TODAY")}
        variant="secondary"
        size="sm"
        className="h-8"
        title={`Jump to ${format(new Date(), "MMM d, yyyy")}`}
      >
        Today · {format(new Date(), "MMM d")}
      </Button>
    </div>
  );
};

export const DataCalendar = ({ data }: DataCalendarProps) => {
  const datedTasks = data.filter(
    (task): task is typeof task & { dueDate: string } => Boolean(task.dueDate),
  );

  const [value, setValue] = useState(
    datedTasks.length > 0 ? new Date(datedTasks[0].dueDate) : new Date(),
  );

  if (data.length === 0) {
    return (
      <EmptyState
        icon={CalendarIcon}
        title="No tasks on the calendar"
        description="Tasks with a due date will appear here."
        className="border rounded-lg bg-muted/30"
      />
    );
  }

  if (datedTasks.length === 0) {
    return (
      <EmptyState
        icon={CalendarIcon}
        title="No due dates set"
        description="Add due dates to tasks to see them on the calendar."
        className="border rounded-lg bg-muted/30"
      />
    );
  }

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearsFromTasks = datedTasks
      .map((task) => new Date(task.dueDate).getFullYear())
      .filter((year) => Number.isFinite(year));
    const minYear = Math.min(currentYear - 5, ...yearsFromTasks, value.getFullYear());
    const maxYear = Math.max(currentYear + 2, ...yearsFromTasks, value.getFullYear());
    return Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  }, [datedTasks, value]);

  const events = datedTasks.map((task) => ({
    start: new Date(task.dueDate),
    end: new Date(task.dueDate),
    title: task.name,
    project: task.project,
    assignee: task.assignee,
    status: task.status,
    id: task.$id,
  }));

  const handleNavigate = (action: "PREV" | "NEXT" | "TODAY") => {
    if (action === "PREV") {
      setValue(subMonths(value, 1));
    } else if (action === "NEXT") {
      setValue(addMonths(value, 1));
    } else if (action === "TODAY") {
      setValue(new Date());
    }
  };

  return (
    <Calendar
      localizer={localizer}
      date={value}
      events={events}
      views={["month"]}
      defaultView="month"
      toolbar
      showAllEvents
      className="h-full"
      formats={{
        weekdayFormat: (date, culture, localizer) =>
          localizer?.format(date, "EEE", culture) ?? "",
      }}
      components={{
        eventWrapper: ({ event }) => (
          <EventCard
            id={event.id}
            title={event.title}
            assignee={event.assignee}
            project={event.project}
            status={event.status}
          />
        ),
        toolbar: () => (
          <CustomToolbar
            date={value}
            onNavigate={handleNavigate}
            onMonthChange={(month) => setValue(setMonth(value, month))}
            onYearChange={(year) => setValue(setYear(value, year))}
            yearOptions={yearOptions}
          />
        ),
      }}
    />
  );
};
