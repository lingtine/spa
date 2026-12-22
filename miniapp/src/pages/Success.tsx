import { useState } from "react";
import { Page, Button, useNavigate, useSnackbar } from "zmp-ui";
import { useLocation, useParams } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../store";
import { vnd } from "../i18n";
import { followSpaOA, openPayment } from "../zalo";

export default function Success() {
  const { code } = useParams();
  const { tr } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const deposit = Number(new URLSearchParams(useLocation().search).get("deposit") || 0);
  const [busy, setBusy] = useState(false);

  async function pay() {
    if (!code) return;
    setBusy(true);
    const r = await api.pay(code);
    setBusy(false);
    if (r.ok && r.data.payUrl) await openPayment(r.data.payUrl);
    else openSnackbar({ type: "error", text: r.data.error === "TOO_LATE" ? tr.depositExpired : tr.errGeneric });
  }

  return (
    <Page className="page center" style={{ paddingTop: 48 }}>
      <div style={{ width: 56, height: 56, borderRadius: 28, background: "var(--jade-soft)", color: "var(--jade)", fontSize: 26, display: "grid", placeItems: "center", margin: "0 auto" }}>{deposit ? "₫" : "✓"}</div>
      <div className="h1">{deposit ? tr.depositTitle : tr.successTitle}</div>
      <p className="muted">{deposit ? tr.depositLede.replace("{amount}", vnd(deposit)) : tr.successLede}</p>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="muted">{tr.yourCode}</div>
        <div className="code">{code}</div>
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
        {deposit > 0 && <Button fullWidth loading={busy} onClick={pay}>{tr.payDeposit}</Button>}
        <Button fullWidth variant={deposit ? "secondary" : "primary"} onClick={async () => { await followSpaOA(); navigate("/mine"); }}>{tr.followOA}</Button>
        <Button fullWidth variant="secondary" onClick={() => navigate("/mine")}>{tr.viewMine}</Button>
      </div>
    </Page>
  );
}
