import { prisma } from "../prisma";
import type { ZnsType } from "./templates";

const ZNS_URL = "https://business.openapi.zalo.me/message/template";

export function znsMode(): "mock" | "live" {
  return process.env.ZALO_ZNS_MODE === "live" ? "live" : "mock";
}

type SendArgs = {
  /** The booking the message is about, or… */
  bookingId?: string | null;
  /** …the customer, for messages not tied to one booking (course reminders). */
  customerId?: string | null;
  /** Zalo tracking_id; defaults to the booking id. */
  trackingId?: string;
  type: ZnsType;
  phone: string;
  templateId?: string;
  templateData: Record<string, string>;
};

/** Sends one ZNS and always writes a Notification row. Never throws. */
export async function sendZns({ bookingId = null, customerId = null, trackingId, type, phone, templateId, templateData }: SendArgs) {
  const payload = { phone, template_id: templateId ?? null, template_data: templateData, tracking_id: trackingId ?? bookingId ?? customerId };
  const mode = znsMode();

  if (mode === "mock") {
    return prisma.notification.create({
      data: { bookingId, customerId, type, status: "MOCK", templateId: templateId ?? null, payload: JSON.stringify(payload), response: JSON.stringify({ mock: true, sentAt: new Date().toISOString() }) },
    });
  }

  const token = process.env.ZALO_OA_ACCESS_TOKEN;
  if (!token || !templateId) {
    return prisma.notification.create({
      data: { bookingId, customerId, type, status: "FAILED", templateId: templateId ?? null, payload: JSON.stringify(payload), response: JSON.stringify({ error: "missing ZALO_OA_ACCESS_TOKEN or template id" }) },
    });
  }

  let status = "FAILED";
  let response: unknown;
  try {
    const res = await fetch(ZNS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", access_token: token },
      body: JSON.stringify(payload),
    });
    response = await res.json();
    const err = (response as { error?: number }).error;
    status = res.ok && err === 0 ? "SENT" : "FAILED";
  } catch (e) {
    response = { error: String(e) };
  }
  return prisma.notification.create({
    data: { bookingId, customerId, type, status, templateId, payload: JSON.stringify(payload), response: JSON.stringify(response) },
  });
}
