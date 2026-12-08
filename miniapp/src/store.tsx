import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, type Profile, type Service, type Settings } from "./api";
import { t, type Lang } from "./i18n";
import { zaloLanguage } from "./zalo";

type Store = {
  lang: Lang; setLang: (l: Lang) => void; tr: ReturnType<typeof t>;
  services: Service[]; settings: Settings | null;
  profile: Profile | null; setProfile: (p: Profile | null) => void;
  reloadServices: () => void;
};
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>((localStorage.getItem("lang") as Lang) || "vi");
  const [services, setServices] = useState<Service[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const setLang = (l: Lang) => { localStorage.setItem("lang", l); setLangState(l); };
  const reloadServices = () => { api.services(lang).then((r) => r.ok && setServices(r.data.services)); };
  useEffect(() => { if (!localStorage.getItem("lang")) zaloLanguage().then(setLangState); api.settings().then((r) => r.ok && setSettings(r.data)); }, []);
  useEffect(reloadServices, [lang]);
  const value = useMemo(() => ({ lang, setLang, tr: t(lang), services, settings, profile, setProfile, reloadServices }), [lang, services, settings, profile]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("store"); return s; };
