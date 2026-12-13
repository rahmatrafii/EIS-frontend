import type { MouseEvent, ReactNode } from "react";

export function homeScrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

function scrollToSection(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const hash = event.currentTarget.hash;
  const section = document.getElementById(hash.slice(1));
  if (!section) return;

  event.preventDefault();
  if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  section.focus({ preventScroll: true });
  section.scrollIntoView({
    block: "start",
    behavior: homeScrollBehavior(),
  });
}

export function HomeSectionLink({ href, className, children }: {
  href: `#${string}`;
  className?: string;
  children: ReactNode;
}) {
  return <a href={href} className={className} onClick={scrollToSection}>{children}</a>;
}
