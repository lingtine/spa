import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, type Profile, type Service, type Settings } from "./api";
import { t, type Lang } from "./i18n";
import { zaloLanguage } from "./zalo";

export type LoadState = "loading" | "ok" | "error";

type Store = {
  lang: Lang; setLang: (l: Lang) => void; tr: ReturnType<typeof t>;
  services: Service[]; servicesState: LoadState; reloadServices: () => void;
  settings: Settings | null; settingsState: LoadState; reloadSettings: () => void;
  profile: Profile | null; setProfile: (p: Profile | null) => void;
};
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  // ?lang=vi|en (admin preview passes its own language) wins over the saved choice.
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  const forcedLang = urlLang === "vi" || urlLang === "en" ? urlLang : null;
  const [lang, setLangState] = useState<Lang>(forcedLang || (localStorage.getItem("lang") as Lang) || "vi");
  const [services, setServices] = useState<Service[]>([]);
  const [servicesState, setServicesState] = useState<LoadState>("loading");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [settingsState, setSettingsState] = useState<LoadState>("loading");
  const [profile, setProfile] = useState<Profile | null>(null);
  const setLang = (l: Lang) => { localStorage.setItem("lang", l); setLangState(l); };

  const reloadServices = useCallback(() => {
    setServicesState("loading");
    api.services(lang).then((r) => {
      if (r.ok && Array.isArray(r.data.services)) { setServices(r.data.services); setServicesState("ok"); } else setServicesState("error");
    });
  }, [lang]);
  const reloadSettings = useCallback(() => {
    setSettingsState("loading");
    api.settings().then((r) => {
      if (r.ok && r.data.spaName !== undefined) { setSettings(r.data); setSettingsState("ok"); } else setSettingsState("error");
    });
  }, []);

  useEffect(() => { if (!forcedLang && !localStorage.getItem("lang")) zaloLanguage().then(setLangState); reloadSettings(); }, [reloadSettings]);
  useEffect(reloadServices, [reloadServices]);
  const value = useMemo(
    () => ({ lang, setLang, tr: t(lang), services, servicesState, reloadServices, settings, settingsState, reloadSettings, profile, setProfile }),
    [lang, services, servicesState, reloadServices, settings, settingsState, reloadSettings, profile],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("store"); return s; };
