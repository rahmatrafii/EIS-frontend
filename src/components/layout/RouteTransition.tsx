"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const container = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const previous = previousPathname.current;
    previousPathname.current = pathname;
    if (previous === pathname) return;

    const preference = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const root = container.current;
    if (!root || !preference.matches) return;

    // Scope the fade to the page content where a layout exposes a smaller region.
    const target = root.querySelector<HTMLElement>("[data-route-content]") ?? root;
    const animation = target.animate(
      { opacity: [0.76, 1] },
      { id: "route-enter", duration: 200, easing: "cubic-bezier(0.2, 0.65, 0.35, 1)" },
    );

    const cancel = () => animation.cancel();
    preference.addEventListener("change", cancel);
    return () => {
      preference.removeEventListener("change", cancel);
      animation.cancel();
    };
  }, [pathname]);

  return <div ref={container} className="flex min-w-0 flex-1 flex-col">{children}</div>;
}
