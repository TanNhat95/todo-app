"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { DownloadIcon, UploadIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DottedSeparator } from "@/components/dotted-separator";
import { cn } from "@/lib/utils";

import {
  useImportWorkspaces,
  usePreviewWorkspaceImport,
  type ImportPreview,
} from "../api/use-import-workspaces";

export const ImportWorkspacesForm = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const previewMutation = usePreviewWorkspaceImport();
  const importMutation = useImportWorkspaces();

  const onChooseFile = async (next: File | undefined) => {
    if (!next) return;
    setFile(next);
    setPreview(null);
    const data = await previewMutation.mutateAsync(next);
    setPreview(data);
  };

  const onConfirmImport = async () => {
    if (!file || !preview) return;
    if (preview.willCreate === 0) return;
    await importMutation.mutateAsync(file);
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const onClear = () => {
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const busy = previewMutation.isPending || importMutation.isPending;

  return (
    <Card className="w-full border-none shadow-none">
      <CardHeader className="p-7">
        <CardTitle className="text-xl font-bold">Import workspaces</CardTitle>
        <p className="text-sm text-muted-foreground">
          Choose an Excel file to preview rows. Nothing is created until you press
          Import. Existing siteId mappings are flagged and skipped.
        </p>
      </CardHeader>
      <div className="px-7">
        <DottedSeparator />
      </div>
      <CardContent className="p-7 flex flex-col gap-y-4">
        <div className="rounded-md bg-muted p-4 text-sm text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Columns</p>
          <p>
            <code>workspaceName</code>, <code>siteId</code>, <code>unitId</code>{" "}
            (optional), <code>memberEmails</code> (semicolon-separated),{" "}
            <code>defaultAssigneeEmail</code> (optional),{" "}
            <code>slaDays</code> (optional, default 1)
          </p>
          <p>
            Mock sites: <code>MOCK-SITE-A/B/C</code> with{" "}
            <code>ops.*/tech.*@local.dev</code> (seed script; password{" "}
            <code>demo1234</code>). You are always added as admin.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" asChild>
            <a href="/api/workspaces/import/template" download>
              <DownloadIcon className="size-4 mr-2" />
              Download Excel template
            </a>
          </Button>
          <Button variant="ghost" asChild>
            <a href="/api/workspaces/import/template.csv" download>
              CSV fallback
            </a>
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <UploadIcon className="size-4 mr-2" />
            {previewMutation.isPending ? "Previewing…" : "Choose .xlsx / CSV"}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="hidden"
            onChange={(e) => void onChooseFile(e.target.files?.[0])}
          />
        </div>

        {file ? (
          <p className="text-sm text-muted-foreground">Selected: {file.name}</p>
        ) : null}

        {preview ? (
          <div className="space-y-3">
            <p className="text-sm">
              Preview:{" "}
              <span className="text-emerald-700">{preview.willCreate} to create</span>
              {" · "}
              <span className="text-amber-700">
                {preview.alreadyExists} already exist
              </span>
              {" · "}
              <span className="text-red-700">{preview.errors} errors</span>
            </p>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left">
                  <tr>
                    <th className="p-2 font-medium">Row</th>
                    <th className="p-2 font-medium">Workspace</th>
                    <th className="p-2 font-medium">siteId</th>
                    <th className="p-2 font-medium">Status</th>
                    <th className="p-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((r) => (
                    <tr key={r.row} className="border-t align-top">
                      <td className="p-2 tabular-nums">{r.row}</td>
                      <td className="p-2">{r.workspaceName}</td>
                      <td className="p-2 font-mono text-xs">{r.siteId}</td>
                      <td className="p-2">
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-xs font-medium",
                            r.status === "willCreate" &&
                              "bg-emerald-100 text-emerald-800",
                            r.status === "alreadyExists" &&
                              "bg-amber-100 text-amber-900",
                            r.status === "error" && "bg-red-100 text-red-800",
                          )}
                        >
                          {r.status === "willCreate"
                            ? "Will create"
                            : r.status === "alreadyExists"
                              ? "Already exists"
                              : "Error"}
                        </span>
                      </td>
                      <td className="p-2 text-muted-foreground">
                        <ul className="list-disc pl-4">
                          {r.messages.map((m) => (
                            <li key={m}>{m}</li>
                          ))}
                          {r.memberEmails.length > 0 ? (
                            <li>Members: {r.memberEmails.join(", ")}</li>
                          ) : null}
                          {r.defaultAssigneeEmail ? (
                            <li>Default assignee: {r.defaultAssigneeEmail}</li>
                          ) : null}
                          {r.slaDays != null ? (
                            <li>SLA: {r.slaDays} day(s)</li>
                          ) : null}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy || preview.willCreate === 0}
                onClick={() => void onConfirmImport()}
              >
                {importMutation.isPending
                  ? "Importing…"
                  : `Import ${preview.willCreate} workspace(s)`}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={onClear}
              >
                Clear
              </Button>
            </div>
            {preview.willCreate === 0 ? (
              <p className="text-sm text-amber-800">
                Nothing to create — fix errors or remove rows that already exist.
              </p>
            ) : null}
          </div>
        ) : null}

        {importMutation.data ? (
          <div className="text-sm space-y-1">
            <p>
              Last import: created {importMutation.data.created}, skipped{" "}
              {importMutation.data.skippedExisting}, members added{" "}
              {importMutation.data.membersAdded}
            </p>
            {importMutation.data.errors.length > 0 ? (
              <ul className="list-disc pl-5 text-muted-foreground">
                {importMutation.data.errors.slice(0, 10).map((e) => (
                  <li key={`${e.row}-${e.message}`}>
                    Row {e.row}: {e.message}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <DottedSeparator className="py-2" />
        <Button variant="secondary" asChild className="w-fit">
          <Link href="/">Back to workspaces</Link>
        </Button>
      </CardContent>
    </Card>
  );
};
