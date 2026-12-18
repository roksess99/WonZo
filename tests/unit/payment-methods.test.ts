import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { PaymentMethods } from "@/components/layout/PaymentMethods";
import { getMessages } from "@/lib/i18n/messages";

// The ON state of the ways to pay (WZ-4 S-7), which the browser tests cannot reach (their shops run with checking
// out off): the footer shows them only when it is told checking out is on (the layout reads that on the server).

describe("payment methods in the footer", () => {
  for (const locale of ["nl", "en"] as const) {
    const m = getMessages(locale);

    it(`${locale}: on: the text and the three logos, unedited, same visible height, lazy`, () => {
      const html = renderToStaticMarkup(createElement(Footer, { locale, m, showPayment: true }));
      expect(html).toContain(m.payment.methods);
      for (const alt of [m.payment.ideal, m.payment.applePay, m.payment.googlePay]) expect(html).toContain(`alt="${alt}"`);
      const imgs = html.match(/<img [^>]*betaalmethodes[^>]*>/g) ?? [];
      expect(imgs).toHaveLength(3);
      // Equally high as seen: the Google Pay file has 400 of its 742 units of height in the pill, so its box is 72 px.
      const heights = imgs.map((img) => Number(/height="(\d+)"/.exec(img)![1]));
      const visible = [heights[0]!, heights[1]!, (heights[2]! * 400) / 742];
      for (const v of visible) expect(Math.abs(v - 40)).toBeLessThanOrEqual(2);
      for (const img of imgs) {
        expect(img).toContain('loading="lazy"');
        expect(img).toContain('decoding="async"');
        expect(img).toMatch(/width="\d+"/);
      }
      expect(html).not.toMatch(/visa|mastercard/i);
    });

    it(`${locale}: off (the default): nothing about paying`, () => {
      for (const html of [renderToStaticMarkup(createElement(Footer, { locale, m })), renderToStaticMarkup(createElement(Footer, { locale, m, showPayment: false }))]) {
        expect(html).not.toContain("betaalmethodes");
        expect(html).not.toContain(m.payment.methods);
      }
    });
  }

  it("the row keeps at least 10 px of clear space (a quarter of the 40 px logos)", () => {
    const html = renderToStaticMarkup(createElement(PaymentMethods, { labels: getMessages("nl").payment }));
    expect(html).toContain("p-2.5"); // 0.625 rem = 10 px
  });
});
