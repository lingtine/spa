import { Page, Header, Button, useNavigate, useSnackbar } from "zmp-ui";
import { useEffect, useState } from "react";
import { useStore } from "../store";
import { fmt } from "../i18n";
import { ErrorCard, Skeleton } from "../components/States";
import { getSession, type Course } from "../api";
import { loginWithZalo } from "../zalo";

const ddmmyyyy = (d: string) => d.slice(0, 10).split("-").reverse().join("/");

/** "My treatment courses": sessions left, expiry, and a shortcut to book the next one. */
export default function Courses() {
  const { tr, lang, courses, coursesState, reloadCourses, phoneVerified, setProfile } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [busy, setBusy] = useState(false);
  useEffect(reloadCourses, [reloadCourses]);

  // Courses belong to a phone number, so they show only once Zalo has confirmed the user's number.
  const needPhone = !getSession() || !phoneVerified;
  async function sharePhone() {
    setBusy(true);
    try { setProfile((await loginWithZalo(true)).profile); reloadCourses(); }
    catch { openSnackbar({ type: "error", text: tr.zaloAuthFail }); }
    finally { setBusy(false); }
  }

  const card = (c: Course) => {
    const usable = c.state === "ACTIVE" && c.available > 0;
    return (
      <div key={c.id} className={`card course ${c.state === "ACTIVE" ? "" : "bk-past"}`}>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <span>
            <b>{lang === "en" ? c.nameEn : c.nameVi}</b>
            <div className="muted">{lang === "en" ? c.service.nameEn : c.service.nameVi} · {c.service.durationMin} {tr.min}</div>
          </span>
          <span className={`status ${c.state === "ACTIVE" ? "CONFIRMED" : "CANCELLED"}`}>{tr.courseState[c.state] || c.state}</span>
        </div>
        <div className="course-bar" role="img" aria-label={fmt(tr.courseUsed, { used: c.used, total: c.totalSessions })}>
          <span style={{ width: `${(c.used / c.totalSessions) * 100}%` }} />
          <span className="booked" style={{ width: `${(c.booked / c.totalSessions) * 100}%` }} />
        </div>
        <div className="row muted">
          <span>{fmt(tr.courseUsed, { used: c.used, total: c.totalSessions })}{c.booked > 0 ? ` · ${fmt(tr.courseBooked, { n: c.booked })}` : ""}</span>
          <span>{c.expiresOn ? fmt(tr.courseExpires, { date: ddmmyyyy(c.expiresOn) }) : tr.courseNoExpiry}</span>
        </div>
        {usable && <Button size="small" style={{ marginTop: 10 }} onClick={() => navigate(`/booking?service=${c.serviceId}`)}>{fmt(tr.courseBookNext, { n: c.available })}</Button>}
      </div>
    );
  };

  return (
    <Page className="page">
      <Header title={tr.courses} />
      {coursesState === "error" ? <ErrorCard onRetry={reloadCourses} />
        : coursesState === "loading" && courses.length === 0 ? <Skeleton rows={2} height={120} />
        : needPhone ? <div className="card"><div className="muted">{tr.coursesNeedPhone}</div><Button size="small" style={{ marginTop: 10 }} loading={busy} onClick={sharePhone}>{tr.getFromZalo}</Button></div>
        : courses.length === 0 ? <div className="card muted">{tr.coursesEmpty}</div>
        : courses.map(card)}
    </Page>
  );
}
