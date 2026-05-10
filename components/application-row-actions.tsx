 "use client";

import { useTransition } from "react";
import {
  deleteApplication,
  setApplicationArchived,
  setApplicationStage
} from "@/src/applications/actions";
import { Trash2 } from "lucide-react";

type Stage = { id: number; name: string };

export function ApplicationRowActions({
  applicationId,
  currentStageId,
  stages,
  archived
}: {
  applicationId: number;
  currentStageId: number;
  stages: Stage[];
  archived: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        className="h-8 rounded-md border border-neutral-200 bg-white px-2 text-xs"
        value={String(currentStageId)}
        disabled={pending}
        onChange={(e) => {
          const stageId = Number(e.target.value);
          startTransition(async () => {
            await setApplicationStage({ applicationId, stageId });
          });
        }}
      >
        {stages.map((s) => (
          <option key={s.id} value={String(s.id)}>
            {s.name}
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={pending}
        className="h-8 rounded-md border border-neutral-200 px-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-60"
        onClick={() => {
          startTransition(async () => {
            await setApplicationArchived({ applicationId, archived: !archived });
          });
        }}
      >
        {archived ? "Unarchive" : "Archive"}
      </button>
      <button
        type="button"
        disabled={pending}
        aria-label="Delete application"
        className="h-8 w-8 rounded-md border border-neutral-200 text-neutral-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
        onClick={() => {
          if (!window.confirm("Delete this application? This cannot be undone.")) {
            return;
          }
          startTransition(async () => {
            await deleteApplication({ applicationId });
          });
        }}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

