-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "siteId" TEXT,
ADD COLUMN     "unitId" TEXT,
ADD COLUMN     "defaultAssigneeId" TEXT;

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "alarmId" TEXT,
ADD COLUMN     "ruleKey" TEXT,
ADD COLUMN     "severity" TEXT,
ADD COLUMN     "alarmLink" TEXT,
ADD COLUMN     "createdBy" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Workspace_siteId_key" ON "Workspace"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "Workspace_unitId_key" ON "Workspace"("unitId");

-- CreateIndex
CREATE UNIQUE INDEX "Task_alarmId_key" ON "Task"("alarmId");
