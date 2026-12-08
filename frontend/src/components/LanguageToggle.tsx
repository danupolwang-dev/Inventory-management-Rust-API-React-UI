import { useI18n } from "../i18n/useI18n";

function LanguageToggle() {
  const { language, setLanguage } = useI18n();

  const next = language === "th" ? "en" : "th";

  return (
    <button
      type="button"
      className="language-toggle"
      onClick={() => setLanguage(next)}
      aria-label={language === "th" ? "Switch to English" : "สลับเป็นภาษาไทย"}
      title={language === "th" ? "Switch to English" : "สลับเป็นภาษาไทย"}
    >
      {language === "th" ? "EN" : "TH"}
    </button>
  );
}

export default LanguageToggle;
