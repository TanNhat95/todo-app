-- Soft-delete members so DONE tasks can keep historical assignee names.
ALTER TABLE "Member" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- Allow unassigning open tasks when a member leaves.
ALTER TABLE "Task" ALTER COLUMN "assigneeId" DROP NOT NULL;
