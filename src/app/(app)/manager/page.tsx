"use client";

import { ManagerView } from "@/components/manager/ManagerView";
import { Skeleton } from "@/components/ui";
import { useToday } from "@/lib/hooks";

// Not behind ReadyGate: a gym operator can open this preview without completing member onboarding.
export default function ManagerPage() {
  const today = useToday();
  if (today === null) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }
  return <ManagerView today={today} />;
}
