import type { Metadata } from "next";
import MobileChat from "@/components/mobile/MobileChat";

export const metadata: Metadata = {
  title: "Chat · Docket",
};

export default function MobileChatPage() {
  return <MobileChat />;
}
