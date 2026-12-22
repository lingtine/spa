import { useEffect, useState } from "react";
import { Page, Header } from "zmp-ui";
import { useParams } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../store";
import { fmt, vnd } from "../i18n";
import { ErrorCard, Skeleton } from "../components/States";

/** Plain text from admin: blank lines split blocks, "- " lines are bullets, "1. Title" lines are headings. */
function Prose({ text }: { text: string }) {
  return (
    <div className="prose doc">
      {text.split(/\n\s*\n/).map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const bullets = lines.filter((l) => /^[-•]\s+/.test(l));
        const head = lines[0] && /^\d+[.)]\s+\S/.test(lines[0]) && lines[0].length < 80 ? lines[0] : null;
        const rest = head ? lines.slice(1) : lines;
        return (
          <section key={i}>
            {head && <h3>{head}</h3>}
            {rest.filter((l) => !/^[-•]\s+/.test(l)).length > 0 && <p>{rest.filter((l) => !/^[-•]\s+/.test(l)).join(" ")}</p>}
            {bullets.length > 0 && <ul>{bullets.map((l, j) => <li key={j}>{l.replace(/^[-•]\s+/, "")}</li>)}</ul>}
          </section>
        );
      })}
    </div>
  );
}

export default function Policy() {
  const { kind = "privacy" } = useParams();
  const { tr, settings } = useStore();
  const [doc, setDoc] = useState<{ privacy: string; terms: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const load = () => { setFailed(false); api.policies().then((r) => (r.ok ? setDoc(r.data) : setFailed(true))); };
  useEffect(() => { if (kind !== "booking") load(); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = kind === "booking" ? tr.policy : kind === "terms" ? tr.terms : tr.privacy;
  const lead = (m: number) => (m % 60 === 0 ? `${m / 60} ${tr.hoursUnit}` : `${m} ${tr.minUnit}`);
  const dep = settings?.deposit;
  const text = kind === "terms" ? doc?.terms : doc?.privacy;

  return (
    <Page className="page">
      <Header title={title} />
      {kind === "booking" ? (!settings ? <Skeleton rows={1} height={140} /> : (
        <ul className="card policy">
          <li>{fmt(tr.policyCancel, { lead: lead(settings.cancelLeadMin) })}</li>
          <li>{fmt(tr.policyReschedule, { n: settings.maxReschedules })}</li>
          <li>{dep?.mode === "ALL" ? fmt(tr.policyDeposit, { value: dep.type === "PERCENT" ? `${dep.value}%` : vnd(dep.value), min: dep.expireMin }) : dep?.mode === "NO_SHOW" ? tr.depositMaybe : tr.policyNoDeposit}</li>
        </ul>
      )) : failed ? <ErrorCard onRetry={load} /> : !doc ? <Skeleton rows={1} height={320} /> : (
        <div className="card">{text?.trim() ? <Prose text={text} /> : <div className="muted">{tr.policyEmpty}</div>}</div>
      )}
    </Page>
  );
}
