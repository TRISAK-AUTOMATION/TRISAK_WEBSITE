import { useLanguage } from "../i18n/LanguageContext.jsx";

/** Two-line "Your Trusted Partner / Authorized Distributor" heading of the
 *  TRISAK GROUP section (heavy italic; accent word and line 2 in brand blue). */
export function GroupWordmark() {
  const { t } = useLanguage();
  return (
    <span className="group-wordmark">
      <span className="group-wordmark__top">
        {t("home.groupTitlePre")}
        <span className="group-wordmark__accent">{t("home.groupTitleAccent")}</span>
        {t("home.groupTitlePost")}
      </span>{" "}
      <span className="group-wordmark__bottom">{t("home.groupTitleLine2")}</span>
    </span>
  );
}
