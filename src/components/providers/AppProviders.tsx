"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initClientAnalytics, initClientAppCheck } from "@/lib/firebase";

gsap.registerPlugin(ScrollTrigger);

function SmoothScrollAndTriggers() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isAdminRoute) return;

    // Prevent mobile address bar show/hide height changes from triggering ScrollTrigger jumps
    ScrollTrigger.config({ ignoreMobileResize: true });

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    const finePointerQuery = window.matchMedia(
      "(pointer: fine) and (hover: hover)"
    );

    // Let mobile touch devices use native OS compositor momentum scrolling without JS hijacking
    if (reducedMotionQuery.matches || !finePointerQuery.matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      autoResize: true,
    });

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", onLenisScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    let refreshTimer: number | undefined;
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        lenis.resize();
        ScrollTrigger.refresh();
      }, 160);
    };

    const resizeObserver = new ResizeObserver(scheduleRefresh);
    resizeObserver.observe(document.body);

    const onLoad = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };
    window.addEventListener("load", onLoad);

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener("load", onLoad);
      resizeObserver.disconnect();
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
    };
  }, [isAdminRoute]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    initClientAppCheck();
    void initClientAnalytics();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={null}>
        <SmoothScrollAndTriggers />
      </Suspense>
      {children}
    </MotionConfig>
  );
}
