"use client";

import { ClipboardList, Clock } from "lucide-react";
import { LINKS } from "@/lib/links";
import { ExternalLink } from "./ExternalLink";
import { Modal } from "./Modal";
import { Button, buttonClass } from "./ui";

/** Points testers to the team's Google Form survey (responses are collected by Google Forms, not this app). */
export function FeedbackModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Help us improve EasyLift">
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-soft">
          <ClipboardList className="size-5" aria-hidden="true" />
        </span>
        <div className="text-sm">
          <p className="text-ink">
            Tell us what worked, what didn&apos;t, and whether you&apos;d use EasyLift at your gym.
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-muted">
            <Clock className="size-3.5" aria-hidden="true" />
            The survey takes about 2–3 minutes.
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs text-subtle">Opens our Google Form in a new tab. Your answers go to the EasyLift team.</p>
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row">
        <Button variant="secondary" className="sm:flex-1" onClick={onClose}>
          Maybe later
        </Button>
        <ExternalLink
          href={LINKS.survey}
          onClick={onClose}
          className={buttonClass("primary", "md", "sm:flex-1")}
          iconClassName="size-4"
        >
          Take the Survey
        </ExternalLink>
      </div>
    </Modal>
  );
}
