"use client";

// Files and links shared to Docket from other Android apps ("Share → Docket"). The native shell
// (android/app/src/main/java/com/docketnova/app/MainActivity.java) keeps the shared item and exposes
// it as window.DocketAndroid.takeShared(); when the app is already open it also fires "docket:shared".

export type SharedItem =
  | { kind: "file"; name: string; type: string; data: string /* base64 */ }
  | { kind: "text"; text: string };

declare global {
  interface Window {
    DocketAndroid?: { takeShared(): string | null };
  }
}

/** The item shared to the app, if any (each item is handed out once). */
export function takeShared(): SharedItem | null {
  try {
    const raw = window.DocketAndroid?.takeShared();
    return raw ? (JSON.parse(raw) as SharedItem) : null;
  } catch {
    return null;
  }
}

export function sharedToFile(item: Extract<SharedItem, { kind: "file" }>): File {
  const bin = atob(item.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], item.name || "shared-document", { type: item.type || "application/octet-stream" });
}

/** A link inside shared text (apps often share "Title https://…"). */
export function linkIn(text: string): string | null {
  return text.match(/https?:\/\/[^\s<>"']+/i)?.[0] ?? null;
}
