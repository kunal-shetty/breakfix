"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Onboarding from "./Onboarding";
import Splash from "./Splash";

const ONBOARDED_KEY = "docket.onboarded";

/**
 * The /mobile entry point: splash screen, then onboarding on a first visit, then the chat.
 * Returning users go from the splash straight to the chat.
 */
export default function MobileEntry() {
  const router = useRouter();
  const [phase, setPhase] = useState<"splash" | "onboarding">("splash");

  // warm up the chat while the splash is showing
  useEffect(() => router.prefetch("/mobile/chat"), [router]);

  const toChat = useCallback(() => {
    localStorage.setItem(ONBOARDED_KEY, "yes");
    router.replace("/mobile/chat");
  }, [router]);

  const afterSplash = useCallback(() => {
    if (localStorage.getItem(ONBOARDED_KEY)) router.replace("/mobile/chat");
    else setPhase("onboarding");
  }, [router]);

  return phase === "splash" ? <Splash onDone={afterSplash} /> : <Onboarding onFinish={toChat} />;
}
