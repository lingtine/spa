import { Page, Button, useNavigate } from "zmp-ui";
import { useParams } from "react-router-dom";
import { useStore } from "../store";
import { followSpaOA } from "../zalo";

export default function Success() {
  const { code } = useParams();
  const { tr } = useStore();
  const navigate = useNavigate();
  return (
    <Page className="page center" style={{ paddingTop: 48 }}>
      <div style={{ width: 56, height: 56, borderRadius: 28, background: "var(--jade-soft)", color: "var(--jade)", fontSize: 26, display: "grid", placeItems: "center", margin: "0 auto" }}>✓</div>
      <div className="h1">{tr.successTitle}</div>
      <p className="muted">{tr.successLede}</p>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="muted">{tr.yourCode}</div>
        <div className="code">{code}</div>
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
        <Button fullWidth onClick={async () => { await followSpaOA(); navigate("/mine"); }}>{tr.followOA}</Button>
        <Button fullWidth variant="secondary" onClick={() => navigate("/mine")}>{tr.viewMine}</Button>
      </div>
    </Page>
  );
}
