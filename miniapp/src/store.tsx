import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getSession, type Course, type Profile, type Service, type Settings } from "./api";
import { t, type Lang } from "./i18n";
import { zaloLanguage } from "./zalo";

export type LoadState = "loading" | "ok" | "error";

type Store = {
  lang: Lang; setLang: (l: Lang) => void; tr: ReturnType<typeof t>;
  services: Service[]; servicesState: LoadState; reloadServices: () => void;
  settings: Settings | null; settingsState: LoadState; reloadSettings: () => void;
  profile: Profile | null; setProfile: (p: Profile | null) => void;
  /** Treatment courses of the signed-in user (empty when signed out). */
  courses: Course[]; coursesState: LoadState; reloadCourses: () => void;
  /** false = signed in without a Zalo-verified phone: courses stay hidden until the user shares it. */
  phoneVerified: boolean;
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
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesState, setCoursesState] = useState<LoadState>("ok");
  const [phoneVerified, setPhoneVerified] = useState(true);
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
  const reloadCourses = useCallback(() => {
    if (!getSession()) { setCourses([]); setCoursesState("ok"); return; }
    setCoursesState("loading");
    api.courses().then((r) => {
      if (r.ok && Array.isArray(r.data.packages)) { setCourses(r.data.packages); setPhoneVerified(r.data.phoneVerified !== false); setCoursesState("ok"); }
      // An expired session is simply "no courses", not an error screen.
      else if (r.status === 401) { setCourses([]); setCoursesState("ok"); }
      else setCoursesState("error");
    });
  }, []);
  useEffect(reloadServices, [reloadServices]);
  // Signing in (or a saved session at start) reveals the user's courses.
  useEffect(reloadCourses, [reloadCourses, profile?.zaloUserId]);
  const value = useMemo(
    () => ({ lang, setLang, tr: t(lang), services, servicesState, reloadServices, settings, settingsState, reloadSettings, profile, setProfile, courses, coursesState, reloadCourses, phoneVerified }),
    [lang, services, servicesState, reloadServices, settings, settingsState, reloadSettings, profile, courses, coursesState, reloadCourses, phoneVerified],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("store"); return s; };
