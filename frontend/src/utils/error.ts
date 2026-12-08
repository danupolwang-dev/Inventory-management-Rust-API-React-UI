import axios from "axios";

import { messages } from "../i18n/messages";

// Reads the language saved by the i18n provider (works outside React too).
function currentLanguage(): "en" | "th" {
  const saved = localStorage.getItem("language");

  if (saved === "en" || saved === "th") return saved;

  return navigator.language?.toLowerCase().startsWith("th") ? "th" : "en";
}

// Turns an unknown error into a short, user-facing message.
export function getErrorMessage(err: unknown): string {
  const text = messages[currentLanguage()];

  if (axios.isAxiosError(err)) {
    const status = err.response?.status;

    if (status === 401) {
      return text.errSession;
    }

    if (status === 403) {
      return text.errForbidden;
    }

    return (
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message
    );
  }

  return text.errGeneric;
}
