import { useState } from "react";
import { Page, Header } from "zmp-ui";
import { useStore } from "../store";
import ServiceItem from "../components/ServiceItem";

export default function Services() {
  const { tr, services } = useStore();
  const [cat, setCat] = useState<string>("");
  const cats = [...new Set(services.map((s) => s.category))];
  const list = cat ? services.filter((s) => s.category === cat) : services;
  return (
    <Page className="page">
      <Header title={tr.services} showBackIcon={false} />
      <div className="chips" style={{ marginTop: 8 }}>
        <button type="button" className={`chip ${cat === "" ? "on" : ""}`} onClick={() => setCat("")}>{tr.all}</button>
        {cats.map((c) => <button key={c} type="button" className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{tr.category[c] || c}</button>)}
      </div>
      <div style={{ marginTop: 10 }}>{list.map((s) => <ServiceItem key={s.id} s={s} />)}</div>
    </Page>
  );
}
