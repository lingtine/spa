import { describe, expect, it } from "vitest";
import { faqJsonLd, ldString, serviceJsonLd, spaJsonLd } from "./structured-data";

describe("structured data", () => {
  it("omits aggregateRating without reviews and includes it with reviews", () => {
    const base = { locale: "vi", spa: { spaName: "Sen Spa", hotline: "0909 123 456", address: "12 Nguyễn Huệ" }, hours: [], description: "d" };
    expect(spaJsonLd({ ...base, rating: { count: 0, average: 0 } })).not.toHaveProperty("aggregateRating");
    const withRating = spaJsonLd({ ...base, rating: { count: 18, average: 4.6 } });
    expect(withRating.aggregateRating).toMatchObject({ ratingValue: 4.6, reviewCount: 18 });
    expect(withRating.telephone).toBe("0909123456");
  });

  it("builds an Offer in VND with an absolute booking URL", () => {
    const s = serviceJsonLd({ locale: "vi", slug: "massage-chan", name: "Massage chân", description: "x", price: 220000, durationMin: 45, category: "massage" });
    expect(s.offers).toMatchObject({ price: 220000, priceCurrency: "VND" });
    expect(s.offers.url).toMatch(/^https?:\/\/.+\/vi\/booking\?service=massage-chan$/);
  });

  it("escapes < so a value cannot close the script tag", () => {
    expect(ldString(faqJsonLd([{ q: "</script>", a: "a" }]))).not.toContain("</script>");
  });
});
