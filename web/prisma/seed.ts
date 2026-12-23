/**
 * Prints seed SQL for D1 to stdout.
 *   npm run db:seed:local   (local D1)
 *   npm run db:seed:remote  (Cloudflare D1)
 */
import { addDays, format } from "date-fns";


const services = [
  { slug: "massage-body-da-nong", nameVi: "Massage body đá nóng", nameEn: "Hot stone body massage", descVi: "Massage toàn thân kết hợp đá bazan nóng, giúp thư giãn sâu cơ bắp và lưu thông khí huyết.", descEn: "Full-body massage with heated basalt stones for deep muscle relaxation and circulation.", category: "massage", price: 450000, durationMin: 90, sortOrder: 1 },
  { slug: "massage-body-thu-gian", nameVi: "Massage body thư giãn", nameEn: "Relaxing body massage", descVi: "Massage toàn thân với tinh dầu thiên nhiên, lực tay vừa phải, phù hợp mọi độ tuổi.", descEn: "Full-body massage with natural essential oils and medium pressure, suitable for all ages.", category: "massage", price: 350000, durationMin: 60, sortOrder: 2 },
  { slug: "massage-chan", nameVi: "Massage chân thư giãn", nameEn: "Foot reflexology", descVi: "Ngâm chân thảo dược, bấm huyệt bàn chân, giảm mỏi sau ngày dài.", descEn: "Herbal foot soak and reflexology to ease fatigue after a long day.", category: "massage", price: 220000, durationMin: 45, sortOrder: 3 },
  { slug: "goi-dau-duong-sinh", nameVi: "Gội đầu dưỡng sinh", nameEn: "Herbal head spa", descVi: "Gội đầu thảo dược, massage đầu vai gáy, chườm nóng vùng mắt.", descEn: "Herbal hair wash with head, neck and shoulder massage and warm eye compress.", category: "hair", price: 180000, durationMin: 60, sortOrder: 4 },
  { slug: "cham-soc-da-co-ban", nameVi: "Chăm sóc da cơ bản", nameEn: "Basic facial", descVi: "Làm sạch sâu, tẩy tế bào chết, đắp mặt nạ dưỡng ẩm theo loại da.", descEn: "Deep cleanse, exfoliation and a hydrating mask matched to your skin type.", category: "facial", price: 320000, durationMin: 75, sortOrder: 5 },
  { slug: "cham-soc-da-chuyen-sau", nameVi: "Chăm sóc da chuyên sâu", nameEn: "Advanced facial", descVi: "Điện di vitamin C, ánh sáng sinh học, phù hợp da xỉn màu, thiếu sức sống.", descEn: "Vitamin C iontophoresis and LED therapy for dull, tired skin.", category: "facial", price: 550000, durationMin: 90, sortOrder: 6 },
  { slug: "triet-long-nach", nameVi: "Waxing nách", nameEn: "Underarm waxing", descVi: "Wax nóng, làm dịu bằng gel lô hội sau khi triệt.", descEn: "Hot wax with soothing aloe gel afterwards.", category: "body", price: 120000, durationMin: 30, sortOrder: 7 },
  { slug: "tay-te-bao-chet-toan-than", nameVi: "Tẩy tế bào chết toàn thân", nameEn: "Full-body scrub", descVi: "Muối biển và dầu dừa, da mềm mịn tức thì.", descEn: "Sea salt and coconut oil scrub for instantly softer skin.", category: "body", price: 280000, durationMin: 45, sortOrder: 8 },
  { slug: "nail-co-ban", nameVi: "Nail cơ bản (cắt da, sơn gel)", nameEn: "Basic manicure with gel", descVi: "Cắt da, dũa móng, sơn gel một màu.", descEn: "Cuticle care, filing and single-colour gel polish.", category: "nail", price: 150000, durationMin: 60, sortOrder: 9 },
  { slug: "combo-thu-gian-tron-goi", nameVi: "Combo thư giãn trọn gói", nameEn: "Full relaxation combo", descVi: "Gội đầu dưỡng sinh + massage body 60 phút + chăm sóc da cơ bản. Tiết kiệm 150.000đ.", descEn: "Head spa + 60-minute body massage + basic facial. Save 150,000đ.", category: "combo", price: 700000, durationMin: 180, sortOrder: 10 },
];

function code() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `SPA-${s}`;
}

const q = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "1" : "0") : `'${String(v).replace(/'/g, "''")}'`);
const now = new Date().toISOString();
const out: string[] = [];

out.push(`INSERT OR IGNORE INTO "Setting" ("id") VALUES (1);`);
const ids: Record<string, { id: string; durationMin: number }> = {};
for (const s of services) {
  const id = `svc_${s.slug}`;
  ids[s.slug] = { id, durationMin: s.durationMin };
  out.push(`INSERT INTO "Service" ("id","slug","nameVi","nameEn","descVi","descEn","category","price","durationMin","active","sortOrder","createdAt","updatedAt") VALUES (${[id, s.slug, s.nameVi, s.nameEn, s.descVi, s.descEn, s.category, s.price, s.durationMin, true, s.sortOrder, now, now].map(q).join(",")}) ON CONFLICT("slug") DO UPDATE SET "nameVi"=excluded."nameVi","nameEn"=excluded."nameEn","descVi"=excluded."descVi","descEn"=excluded."descEn","category"=excluded."category","price"=excluded."price","durationMin"=excluded."durationMin","sortOrder"=excluded."sortOrder","updatedAt"=excluded."updatedAt";`);
}

if (process.argv.includes("--with-samples")) {
  // Treatment courses (prepaid sessions) for the local price list; sold to customers in the admin.
  const courses = [
    { id: "pkg_massage_10", slug: "massage-body-thu-gian", nameVi: "Liệu trình 10 buổi massage body", nameEn: "10-session body massage course", sessions: 10, discount: 0.15, validDays: 180 },
    { id: "pkg_facial_5", slug: "cham-soc-da-chuyen-sau", nameVi: "Liệu trình 5 buổi chăm sóc da chuyên sâu", nameEn: "5-session advanced facial course", sessions: 5, discount: 0.1, validDays: 120 },
  ];
  courses.forEach((c, i) => {
    const svc = services.find((s) => s.slug === c.slug)!;
    const price = Math.round((svc.price * c.sessions * (1 - c.discount)) / 10000) * 10000;
    out.push(`INSERT OR IGNORE INTO "Package" ("id","nameVi","nameEn","serviceId","sessions","price","validDays","active","sortOrder","createdAt","updatedAt") VALUES (${[c.id, c.nameVi, c.nameEn, ids[c.slug].id, c.sessions, price, c.validDays, true, i + 1, now, now].map(q).join(",")});`);
  });

  const today = new Date();
  const samples = [
    { slug: "massage-body-da-nong", day: 0, start: "14:30", status: "CONFIRMED", name: "Thu Hà", phone: "0909123456", note: "Xin KTV nữ", source: "WEB" },
    { slug: "cham-soc-da-co-ban", day: 0, start: "09:00", status: "CONFIRMED", name: "Lan Anh", phone: "0903111222", source: "MINIAPP" },
    { slug: "goi-dau-duong-sinh", day: 0, start: "11:00", status: "PENDING", name: "Hồng Vân", phone: "0912345678", source: "WEB" },
    { slug: "massage-body-thu-gian", day: 1, start: "10:00", status: "CONFIRMED", name: "Minh Thư", phone: "0987654321", source: "MINIAPP" },
    { slug: "nail-co-ban", day: 1, start: "16:00", status: "PENDING", name: "Ngọc Trinh", phone: "0933222111", source: "WEB" },
    { slug: "combo-thu-gian-tron-goi", day: -1, start: "13:00", status: "COMPLETED", name: "Kim Chi", phone: "0944555666", source: "ADMIN" },
  ] as { slug: string; day: number; start: string; status: string; name: string; phone: string; note?: string; source: string }[];
  for (const b of samples) {
    const svc = ids[b.slug];
    const [h, m] = b.start.split(":").map(Number);
    const endMin = h * 60 + m + svc.durationMin;
    const end = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
    const date = format(addDays(today, b.day), "yyyy-MM-dd");
    out.push(`INSERT INTO "Booking" ("id","code","serviceId","date","startTime","endTime","status","customerName","phone","note","locale","source","createdAt","updatedAt") VALUES (${[crypto.randomUUID(), code(), svc.id, date, b.start, end, b.status, b.name, b.phone, b.note ?? null, "vi", b.source, now, now].map(q).join(",")});`);
  }
}

console.log(out.join("\n"));
