import { ExternalLink as ExternalLinkIcon } from "lucide-react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { cx } from "./ui";

/**
 * Link that opens in a new tab, with an external-link icon and a screen-reader hint.
 * A custom className replaces the default inline-flex layout, so include one.
 */
export function ExternalLink({
  href,
  children,
  className,
  iconClassName = "size-3.5",
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "target" | "rel"> & {
  href: string;
  children: ReactNode;
  iconClassName?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className ?? "inline-flex items-center gap-1.5"} {...rest}>
      {children}
      <ExternalLinkIcon className={cx("shrink-0 opacity-70", iconClassName)} aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
