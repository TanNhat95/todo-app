"use client";

import Link from "next/link";
import { Fragment } from "react";
import { ArrowLeftIcon, MoreVerticalIcon } from "lucide-react";

import { useCurrent } from "@/features/auth/api/use-current";
import { MemberRole } from "@/features/members/types";
import { useGetMembers } from "@/features/members/api/use-get-members";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { useDeleteMember } from "@/features/members/api/use-delete-member";
import { useGetRemovedMembers } from "@/features/members/api/use-get-removed-members";
import { useRestoreMember } from "@/features/members/api/use-restore-member";
import { useUpdateMember } from "@/features/members/api/use-update-member";
import { useCurrentMember } from "@/features/members/hooks/use-current-member";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";

import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";
import { Separator } from "@/components/ui/separator";
import { DottedSeparator } from "@/components/dotted-separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const MembersList = () => {
  const workspaceId = useWorkspaceId();
  const { data: user } = useCurrent();
  const { isAdmin } = useCurrentMember(workspaceId);
  const [ConfirmDialog, confirm] = useConfirm(
    "Remove member",
    "This removes the member, resets the invite link, and blocks them from rejoining until you restore access.",
    "destructive"
  );

  const { data } = useGetMembers({ workspaceId });
  const { data: removed } = useGetRemovedMembers({
    workspaceId,
    enabled: isAdmin,
  });
  const {
    mutate: deleteMember,
    isPending: isDeletingMember
  } = useDeleteMember();
  const {
    mutate: updateMember,
    isPending: isUpdatingMember
  } = useUpdateMember();
  const {
    mutate: restoreMember,
    isPending: isRestoringMember,
  } = useRestoreMember();

  const handleUpdateMember = (memberId: string, role: MemberRole) => {
    updateMember({
      json: { role },
      param: { memberId },
    });
  };

  const handleDeleteMember = async (memberId: string) => {
    const ok = await confirm();
    if (!ok) return;

    deleteMember({ param: { memberId } }, {
      onSuccess: () => {
        window.location.reload();
      },
    });
  };

  return (
    <Card className="w-full h-full border-none shadow-none">
      <ConfirmDialog />
      <CardHeader className="flex flex-row items-center gap-x-4 p-7 space-y-0">
        <Button asChild variant="secondary" size="sm">
          <Link href={`/workspaces/${workspaceId}`}>
            <ArrowLeftIcon className="size-4 mr-2" />
            Back
          </Link>
        </Button>
        <CardTitle className="text-xl font-bold">
          Members list
        </CardTitle>
      </CardHeader>
      <div className="px-7">
        <DottedSeparator />
      </div>
      <CardContent className="p-7">
        {data?.documents.map((member, index) => (
          <Fragment key={member.$id}>
            <div className="flex items-center gap-2">
              <MemberAvatar
                className="size-10"
                fallbackClassName="text-lg"
                name={member.name}
              />
              <div className="flex flex-col">
                <p className="text-sm font-medium">{member.name}</p>
                <p className="text-xs text-muted-foreground">{member.email}</p>
                <p className="text-xs text-muted-foreground">
                  {member.role === MemberRole.ADMIN ? "Admin" : "Member"}
                </p>
              </div>
              {(isAdmin || member.userId === user?.$id) ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    className="ml-auto"
                    variant="secondary"
                    size="icon"
                  >
                    <MoreVerticalIcon className="size-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="bottom" align="end">
                  {isAdmin ? (
                    <>
                      <DropdownMenuItem
                        className="font-medium cursor-pointer data-[disabled]:cursor-not-allowed"
                        onClick={() => handleUpdateMember(member.$id, MemberRole.ADMIN)}
                        disabled={isUpdatingMember}
                      >
                        Set as Administrator
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="font-medium cursor-pointer data-[disabled]:cursor-not-allowed"
                        onClick={() => handleUpdateMember(member.$id, MemberRole.MEMBER)}
                        disabled={isUpdatingMember}
                      >
                        Set as Member
                      </DropdownMenuItem>
                    </>
                  ) : null}
                  <DropdownMenuItem
                    className="font-medium text-amber-700 cursor-pointer data-[disabled]:cursor-not-allowed"
                    onClick={() => handleDeleteMember(member.$id)}
                    disabled={isDeletingMember}
                  >
                    {member.userId === user?.$id ? "Leave workspace" : `Remove ${member.name}`}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              ) : null}
            </div>
            {index < data.documents.length - 1 && (
              <Separator className="my-2.5" />
            )}
          </Fragment>
        ))}

        {isAdmin && (removed?.documents.length ?? 0) > 0 ? (
          <div className="mt-8">
            <p className="mb-3 text-sm font-medium text-muted-foreground">
              Removed (blocked from invite rejoin)
            </p>
            {removed?.documents.map((member, index) => (
              <Fragment key={member.$id}>
                <div className="flex items-center gap-2">
                  <MemberAvatar
                    className="size-10"
                    fallbackClassName="text-lg"
                    name={member.name}
                  />
                  <div className="flex flex-col">
                    <p className="text-sm font-medium">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                  <Button
                    className="ml-auto"
                    variant="secondary"
                    size="sm"
                    disabled={isRestoringMember}
                    onClick={() => restoreMember({ memberId: member.$id })}
                  >
                    Restore
                  </Button>
                </div>
                {index < (removed?.documents.length ?? 0) - 1 && (
                  <Separator className="my-2.5" />
                )}
              </Fragment>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};
