import { useStore } from "../store";

export default function LangSwitch() {
  const { lang, setLang } = useStore();
  return (
    <div className="lang">
      {(["vi", "en"] as const).map((l) => <button key={l} type="button" className={lang === l ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
    </div>
  );
}
