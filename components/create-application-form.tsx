import { createApplication } from "@/src/applications/actions";

type Stage = { id: number; name: string };

export function CreateApplicationForm({ stages }: { stages: Stage[] }) {
  const defaultStageId =
    stages.find((s) => s.name.toLowerCase() === "applied")?.id ?? stages[0]?.id;

  return (
    <form className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-6" action={createApplication}>
      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Company</label>
        <input
          name="company"
          required
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
          placeholder="Acme"
        />
      </div>
      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Role</label>
        <input
          name="role"
          required
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
          placeholder="Software Engineer"
        />
      </div>
      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Stage</label>
        <select
          name="stageId"
          defaultValue={defaultStageId ? String(defaultStageId) : undefined}
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
        >
          {stages.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Location</label>
        <input
          name="location"
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
          placeholder="NYC / Remote"
        />
      </div>
      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Job URL</label>
        <input
          name="jobUrl"
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
          placeholder="https://…"
        />
      </div>
      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Applied</label>
        <input
          name="appliedDate"
          type="date"
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
        />
      </div>
      <div className="md:col-span-2">
        <label className="text-xs font-medium text-neutral-700">Follow-up</label>
        <input
          name="followUpDate"
          type="date"
          className="mt-1 h-9 w-full rounded-md border border-neutral-200 px-3 text-sm"
        />
      </div>

      <div className="md:col-span-3">
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isRemote"
            value="1"
            className="h-4 w-4"
          />
          Remote
        </label>
      </div>

      <div className="flex items-center gap-3 md:col-span-3 md:justify-end">
        <button
          type="submit"
          className="h-9 rounded-md bg-black px-4 text-sm font-medium text-white disabled:opacity-60"
        >
          Add
        </button>
      </div>
    </form>
  );
}

