import { useEffect, useRef, useState } from "react";
import { Page, Header, Button, Input, useNavigate, useSnackbar } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { api, getSession, isPhone, normalizePhone, setSession, type Gender, type ProfileInput } from "../api";
import { useStore } from "../store";
import { errorText } from "../i18n";
import { HotlineButton } from "../components/States";
import { loginWithZalo } from "../zalo";

const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

export default function ProfileEdit() {
  const { tr, profile, setProfile } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const location = useLocation();
  /** Back to Profile; when opened directly there is no history entry to return to. */
  const leave = () => (location.key !== "default" ? navigate(-1) : navigate("/profile", { replace: true }));
  const fromProfile = (p: typeof profile): ProfileInput => ({ name: p?.name ?? "", phone: p?.phone ?? "", email: p?.email ?? "", birthday: p?.birthday ?? "", gender: p?.gender ?? null });
  const [f, setF] = useState<ProfileInput>(() => fromProfile(profile));
  const touched = useRef(false);
  // Opened directly (or the store only has the short Zalo profile): load the saved one.
  useEffect(() => { if (getSession()) api.profile().then((r) => { if (r.ok && r.data.profile) setProfile(r.data.profile); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (profile && !touched.current) setF(fromProfile(profile)); }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps
  const [err, setErr] = useState<Partial<Record<keyof ProfileInput, string>>>({});
  const [taken, setTaken] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ProfileInput>) => { touched.current = true; setF((x) => ({ ...x, ...patch })); setErr((e) => { const n = { ...e }; for (const k of Object.keys(patch)) delete n[k as keyof ProfileInput]; return n; }); };

  function validate(v: ProfileInput) {
    const e: typeof err = {};
    if (v.name.trim().length < 2) e.name = tr.errName;
    if (!isPhone(v.phone)) e.phone = tr.errPhone;
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = tr.errEmail;
    if (v.birthday && (v.birthday < "1900-01-01" || v.birthday > today())) e.birthday = tr.errBirthday;
    return e;
  }

  async function save() {
    const v = { ...f, name: f.name.trim(), phone: normalizePhone(f.phone), email: f.email.trim() };
    setF(v); setTaken(false);
    const e = validate(v);
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (!getSession()) setProfile((await loginWithZalo(false)).profile);
      let r = await api.saveProfile(v);
      if (r.status === 401) { setSession(null); setProfile((await loginWithZalo(false)).profile); r = await api.saveProfile(v); }
      if (r.ok) { setProfile(r.data.profile); openSnackbar({ type: "success", text: tr.saved }); leave(); return; }
      if (r.data.error === "PHONE_TAKEN") { setTaken(true); setErr({ phone: tr.phoneTaken }); return; }
      if (r.status === 422 && r.data.issues) {
        const is = r.data.issues;
        setErr({ ...(is.name && { name: tr.errName }), ...(is.phone && { phone: tr.errPhone }), ...(is.email && { email: tr.errEmail }), ...(is.birthday && { birthday: tr.errBirthday }) });
        return;
      }
      openSnackbar({ type: "error", text: errorText(tr, r.status, r.data.error) });
    } catch {
      openSnackbar({ type: "error", text: tr.zaloAuthFail });
    } finally { setBusy(false); }
  }

  const genders: [Gender, string][] = [["FEMALE", tr.genderF], ["MALE", tr.genderM], ["OTHER", tr.genderO]];
  return (
    <Page className="page flow has-sticky">
      <Header title={tr.editProfile} onBackClick={leave} />
      <div className="card form-card">
        <Input label={tr.name} value={f.name} autoComplete="name" status={err.name ? "error" : undefined} errorText={err.name} onChange={(e) => set({ name: e.target.value })} />
        <Input label={tr.phone} type="text" inputMode="tel" autoComplete="tel" placeholder={tr.phonePh} value={f.phone} status={err.phone ? "error" : undefined} errorText={err.phone}
          onChange={(e) => set({ phone: e.target.value.replace(/[^\d+\s.-]/g, "").slice(0, 16) })} />
        {taken && <div style={{ margin: "4px 0 8px" }}><HotlineButton /></div>}
        <Input label={tr.email} type="text" inputMode="email" autoComplete="email" placeholder="ten@email.com" value={f.email} status={err.email ? "error" : undefined} errorText={err.email} onChange={(e) => set({ email: e.target.value })} />
        {/* zmp-ui Input has no date type: native picker, styled like the other fields. */}
        <label className="field-label" htmlFor="birthday">{tr.birthday}</label>
        <input id="birthday" className={`date-input ${err.birthday ? "bad" : ""}`} type="date" min="1900-01-01" max={today()} value={f.birthday}
          aria-invalid={err.birthday ? true : undefined} onChange={(e) => set({ birthday: e.target.value })} />
        {err.birthday && <div className="err">{err.birthday}</div>}
        <div className="field-label">{tr.gender}</div>
        <div className="chips" role="radiogroup" aria-label={tr.gender}>
          {genders.map(([g, label]) => (
            <button key={g} type="button" role="radio" aria-checked={f.gender === g} className={`chip ${f.gender === g ? "on" : ""}`} onClick={() => set({ gender: f.gender === g ? null : g })}>{label}</button>
          ))}
        </div>
      </div>
      <div className="sticky"><Button fullWidth loading={busy} onClick={save}>{tr.save}</Button></div>
    </Page>
  );
}
