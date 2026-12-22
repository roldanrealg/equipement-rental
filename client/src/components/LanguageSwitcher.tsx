import { useTranslation } from "react-i18next";
import { useState } from "react";
import { toast } from "sonner";
import { Globe } from "lucide-react";

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const supported = ["en", "zh", "es"] as const;
  const labels: Record<string, string> = { en: "EN", zh: "中", es: "ES" };
  const current = supported.includes(i18n.language as any) ? (i18n.language as typeof supported[number]) : "en";

  const toggle = () => {
    if (loading) return;
    const idx = supported.indexOf(current);
    const target = supported[(idx + 1) % supported.length];
    setLoading(true);
    i18n.loadLanguages(target, error => {
      if (error) { toast.error(t("workspace.languageFailed")); setLoading(false); return; }
      void i18n.changeLanguage(target).finally(() => setLoading(false));
    });
  };

  return (
    <button
      onClick={toggle}
      disabled={loading}
      aria-busy={loading}
      className="flex items-center gap-1.5 px-2 py-1 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
      aria-label="Switch language"
    >
      <Globe size={16} />
      <span className="font-medium">{labels[current]}</span>
    </button>
  );
}
