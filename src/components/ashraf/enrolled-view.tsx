"use client";

import { useMemo } from "react";
import { BookOpen, Radio, LayoutGrid } from "lucide-react";
import { useApp } from "@/lib/store";
import { unenrollLocally } from "@/lib/local-enrollments";
import { useEnrolledIds } from "@/lib/classes";
import { useCatalog } from "@/lib/catalog";
import { BatchCard } from "./batch-card";
import { EmptyBox, Skel } from "./ui";

/** My Course: every batch the learner enrolled in (stored in this browser). */
export function EnrolledView() {
  const { navigate } = useApp();
  const ids = useEnrolledIds();
  const { batches, loading } = useCatalog();
  const mine = useMemo(() => batches.filter((b) => ids.includes(b._id)), [batches, ids]);

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 pb-28 pt-4 sm:px-6 md:pb-12 lg:px-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="ac-ink text-[26px] font-extrabold leading-tight">My Course</h1>
          <p className="ac-muted flex items-center gap-1.5 text-[13px] font-semibold"><Radio className="h-3.5 w-3.5 text-[#DC2626]" /> Enrolled batches · Live section unlocked</p>
        </div>
        <button onClick={() => navigate({ view: "courses" })} className="ac-btn flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold shadow-md shadow-[#5A4BDA]/25"><LayoutGrid className="h-3.5 w-3.5" /> ADD COURSE</button>
      </div>

      {loading && batches.length === 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} className="h-72" />)}</div>
      ) : mine.length === 0 ? (
        <EmptyBox icon={<BookOpen className="h-7 w-7" />} title="Abhi koi batch enroll nahi hai" hint="All Courses se batch chuno aur Enroll karo — wo yahin My Course me khulega." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {mine.map((b) => (
            <div key={b._id} className="space-y-2">
              <BatchCard
                batch={b}
                enrolled
                onOpen={() => navigate({ view: "batch", batchId: b._id, batchName: b.name, batchImage: b.previewImage })}
                onEnroll={() => {}}
              />
              <button onClick={() => unenrollLocally(b._id)} className="ac-muted w-full cursor-pointer text-center text-xs font-semibold underline">Remove from my course</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
