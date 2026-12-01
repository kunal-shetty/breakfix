import type { Mode } from "./sessions";

/**
 * Fix-code mode, on desktop and mobile. Set to false to hide it everywhere: the mode switch, the code
 * composer and examples, its tour steps, older fix-code chats in history, and its mentions on the
 * landing page, onboarding and page descriptions. The /api/fix route stays in place either way.
 */
export const FIX_CODE_ENABLED = true;

/** The mode a new chat starts in. */
export const DEFAULT_MODE: Mode = FIX_CODE_ENABLED ? "fix" : "doc";

/** Keeps the app out of fix mode while it's hidden. */
export const allowedMode = (m: Mode): Mode => (FIX_CODE_ENABLED ? m : "doc");
