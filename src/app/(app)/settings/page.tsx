"use client";

import { ReadyGate } from "@/components/AppShell";
import { Building2, ChevronRight, Download, MessageSquareText, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useAppUI } from "@/components/AppUI";
import { ExternalLink } from "@/components/ExternalLink";
import { LogoMark } from "@/components/Logo";
import { Modal } from "@/components/Modal";
import { Button, Card, CardTitle, PageHeader, buttonClass } from "@/components/ui";
import { resetState, setName } from "@/lib/actions";
import { GYM } from "@/lib/config";
import { useAppData } from "@/lib/hooks";
import { LINKS } from "@/lib/links";
import { toDateKey } from "@/lib/time";

export default function SettingsPage() {
  return (
    <ReadyGate>
      <SettingsView />
    </ReadyGate>
  );
}

function SettingsView() {
  const { state, now } = useAppData();
  const { toast, openFeedback } = useAppUI();
  const router = useRouter();
  const [draft, setDraft] = useState(state.profile.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const nameId = useId();

  const exportFeedback = () => {
    const payload = {
      app: "EasyLift demo",
      gym: GYM.name,
      exportedAt: new Date(now).toISOString(),
      note: "Feedback saved in this browser by an earlier version of the demo.",
      feedback: state.feedback.map((f) => ({ ...f, createdAt: new Date(f.createdAt).toISOString() })),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `easylift-feedback-${toDateKey(new Date(now))}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Exported ${state.feedback.length} feedback ${state.feedback.length === 1 ? "entry" : "entries"}`);
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" subtitle="Your profile, plans, and reports are stored in this browser only." />
      <div className="space-y-4">
        <Card aria-labelledby="profile-title">
          <CardTitle id="profile-title">Profile</CardTitle>
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              setName(draft);
              setDraft(draft.trim() || "Alex");
              toast("Name updated");
            }}
          >
            <div className="flex-1">
              <label htmlFor={nameId} className="mb-1.5 block text-sm font-medium">
                First name
              </label>
              <input
                id={nameId}
                value={draft}
                maxLength={40}
                autoComplete="given-name"
                onChange={(e) => setDraft(e.target.value)}
                className="h-11 w-full rounded-xl border border-line-strong bg-surface-2 px-3 text-sm"
              />
            </div>
            <Button type="submit" disabled={draft.trim() === state.profile.name}>
              Save name
            </Button>
          </form>
        </Card>

        <Card aria-labelledby="feedback-title">
          <CardTitle id="feedback-title">Feedback</CardTitle>
          <p className="text-sm text-muted">
            Share your thoughts in our short Google Form survey (about 2–3 minutes). Responses go to the EasyLift team.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={openFeedback}>
              <MessageSquareText className="size-4" aria-hidden="true" />
              Give feedback
            </Button>
            {/* Only shown to testers who left feedback in an earlier, local-only version of the demo. */}
            {state.feedback.length > 0 && (
              <Button variant="secondary" onClick={exportFeedback}>
                <Download className="size-4" aria-hidden="true" />
                Export earlier feedback ({state.feedback.length})
              </Button>
            )}
          </div>
        </Card>

        <Link
          href="/manager"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand/60 sm:p-5"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-soft">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">For gym managers</span>
            <span className="block text-sm text-muted">Preview the operator dashboard and proposed pricing.</span>
          </span>
          <ChevronRight className="size-5 text-subtle" aria-hidden="true" />
        </Link>

        <Card aria-labelledby="data-title">
          <CardTitle id="data-title">Demo data</CardTitle>
          <dl className="grid grid-cols-2 gap-3 text-center text-sm">
            {[
              ["Saved plans", state.plans.length],
              ["Reports", state.reports.length],
            ].map(([label, n]) => (
              <div key={label} className="rounded-xl bg-surface-2 p-3">
                <dt className="text-xs text-subtle">{label}</dt>
                <dd className="text-lg font-semibold">{n}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted">
            {GYM.name} is a sample scenario: availability and forecasts are simulated. Data you add is not shared between
            browsers or testers.
          </p>
          <Button variant="danger" className="mt-4" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset demo data
          </Button>
        </Card>

        <AboutCard onFeedback={openFeedback} />
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset demo data?"
        description="This deletes your name, preferences, saved plans, and reports from this browser. It can't be undone."
      >
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              setConfirmReset(false);
              resetState();
              router.replace("/");
            }}
          >
            Reset everything
          </Button>
        </div>
      </Modal>
    </div>
  );
}

const TEAM = [
  { name: "Anthony Cooper", role: "Marketing & Research" },
  { name: "Kobi Okafor", role: "Sales & Partnerships" },
  { name: "Maithili Revankar", role: "Product & Strategy" },
  { name: "Pranav Buregoni", role: "Software Engineering" },
  { name: "Vansh Talreja", role: "AI & Data Engineering" },
];

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("");

function AboutCard({ onFeedback }: { onFeedback: () => void }) {
  return (
    <Card aria-labelledby="about-title">
      <div className="flex items-center gap-3">
        <LogoMark className="h-9 w-auto" />
        <div>
          <h2 id="about-title" className="text-base font-semibold tracking-tight">
            About EasyLift
          </h2>
          <p className="text-sm text-brand-soft">Less waiting. More lifting.</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">
        EasyLift forecasts demand for the specific equipment your workout needs, so you can pick a time when the squat
        racks or benches are free instead of guessing from how crowded the gym looks.
      </p>

      <h3 className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-subtle">The team</h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {TEAM.map((m) => (
          <li key={m.name} className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/20 text-xs font-bold text-brand-soft ring-1 ring-inset ring-brand/40"
              aria-hidden="true"
            >
              {initials(m.name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{m.name}</span>
              <span className="block truncate text-xs text-muted">{m.role}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap gap-2">
        <ExternalLink href={LINKS.website} className={buttonClass("secondary", "sm")}>
          Visit our website
        </ExternalLink>
        <ExternalLink href={LINKS.demo} className={buttonClass("secondary", "sm")}>
          Watch the demo
        </ExternalLink>
        <button type="button" onClick={onFeedback} className={buttonClass("secondary", "sm")}>
          <MessageSquareText className="size-4" aria-hidden="true" />
          Give feedback
        </button>
      </div>
    </Card>
  );
}
