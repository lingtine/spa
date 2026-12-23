import { getCustomerPackage, updateCustomerPackage, updateCustomerPackageSchema } from "@/lib/packages";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Một liệu trình của khách kèm nhật ký từng buổi đã trừ. */
export const GET = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const customerPackage = await getCustomerPackage((await params).id);
  if (!customerPackage) throw new HttpError(404, "NOT_FOUND");
  return adminJson(req, { customerPackage });
});

/** Sửa hạn dùng / ghi chú, huỷ liệu trình (cancelled=true) hoặc khôi phục. */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const input = updateCustomerPackageSchema.parse(await readJson(req));
  const customerPackage = await updateCustomerPackage((await params).id, input);
  return adminJson(req, { customerPackage });
});
