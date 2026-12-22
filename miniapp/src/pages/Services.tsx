import { useState } from "react";
import { Page, Header } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { useStore } from "../store";
import { ServiceList } from "../components/States";

export default function Services() {
  const { tr, services } = useStore();
  const [cat, setCat] = useState<string>(() => new URLSearchParams(useLocation().search).get("cat") || "");
  const cats = [...new Set(services.map((s) => s.category))];
  return (
    <Page className="page">
      <Header title={tr.services} showBackIcon={false} />
      {cats.length > 1 && (
        <div className="chips chips-sticky">
          <button type="button" className={`chip ${cat === "" ? "on" : ""}`} onClick={() => setCat("")}>{tr.all}</button>
          {cats.map((c) => <button key={c} type="button" className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{tr.category[c] || c}</button>)}
        </div>
      )}
      <div className="list"><ServiceList category={cat || undefined} /></div>
    </Page>
  );
}
