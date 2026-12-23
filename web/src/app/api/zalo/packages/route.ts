import { json, preflight } from "@/lib/api";
import { zaloSessionOf } from "@/lib/zalo";
import { listCustomerPackages, publicPackage } from "@/lib/packages";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/**
 * Liệu trình của khách có SĐT mà Zalo xác thực cho user này: còn bao nhiêu buổi, hạn dùng.
 * `phoneVerified: false` = phiên đăng nhập chưa có SĐT từ Zalo (user chưa cấp quyền SĐT).
 */
export async function GET(req: Request) {
  const session = await zaloSessionOf(req);
  if (!session) return json(req, { error: "unauthorized" }, { status: 401 });
  if (!session.verifiedPhone) return json(req, { packages: [], phoneVerified: false });
  const rows = await listCustomerPackages({ customer: { phone: session.verifiedPhone }, cancelledAt: null }, { take: 50 });
  return json(req, { packages: rows.map(publicPackage), phoneVerified: true });
}
