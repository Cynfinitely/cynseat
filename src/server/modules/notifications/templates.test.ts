import { describe, expect, it } from "vitest";
import { emailLocales, renderEmail, toEmailLocale, type EmailTemplate } from "./templates";

const samples: EmailTemplate[] = [
  { template: "verifyEmail", data: { name: "Aino", url: "https://x.test/v?token=1" } },
  { template: "resetPassword", data: { name: "Aino", url: "https://x.test/r?token=1" } },
  {
    template: "orgInvitation",
    data: {
      inviter: "Metin",
      organization: "Tiyatro",
      role: "door_staff",
      url: "https://x.test/i",
    },
  },
  { template: "orgApproved", data: { organization: "Tiyatro", url: "https://x.test/d" } },
  {
    template: "orgRejected",
    data: { organization: "Tiyatro", url: "https://x.test/d", note: "No" },
  },
  { template: "orgSuspended", data: { organization: "Tiyatro", url: "https://x.test/d" } },
  {
    template: "orderLink",
    data: { event: "Bir Masal", reference: "K7QM2XWP", url: "https://x.test/o" },
  },
  {
    template: "orderRefunded",
    data: {
      name: "Aino",
      event: "Bir Masal",
      reference: "K7QM2XWP",
      amount: "€10.00",
      url: "https://x.test/o",
    },
  },
  {
    template: "orderConfirmation",
    data: {
      name: "Aino",
      event: "Bir Masal",
      when: "10 January",
      reference: "K7QM2XWP",
      tickets: "2",
      url: "https://x.test/orders/t",
    },
  },
];

describe("renderEmail", () => {
  for (const locale of emailLocales) {
    for (const template of ["orderConfirmation", "eventPass", "orderLink"] as const) {
      it(`${template} keeps the complete description below the ticket link in ${locale}`, () => {
        const description = "Kapı açılışı & giriş\n\n" + "a".repeat(3000) + "\n<b>Son</b>";
        const data = {
          name: "Aino",
          event: "Konser",
          when: "17:00",
          reference: "K7QM2XWP",
          tickets: "1",
          pass: "Görevli",
          url: "https://x.test/orders/t",
          description,
        };
        const { html, text } = renderEmail(locale, { template, data });
        expect(text).toContain(description);
        expect(html).toContain(
          "Kapı açılışı &amp; giriş<br><br>" + "a".repeat(3000) + "<br>&lt;b&gt;Son&lt;/b&gt;",
        );
        expect(html.indexOf("Kapı")).toBeGreaterThan(html.indexOf(data.url));
        expect(
          renderEmail(locale, { template, data: { ...data, description: "  " } }).html,
        ).not.toContain("<h2");
      });
    }
    for (const sample of samples) {
      it(`${sample.template} renders in ${locale} with no unfilled placeholders`, () => {
        const email = renderEmail(locale, sample);
        for (const part of [email.subject, email.text, email.html]) {
          expect(part).not.toMatch(/\{\w+\}/);
        }
        expect(email.text).toContain(sample.data.url);
        const links = [...email.html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag);
        expect(links).toHaveLength(2);
        for (const link of links) expect(link).toContain("ses:no-track");
        expect(email.html).toContain(`lang="${locale}"`);
      });
    }
  }

  it("translates the role in invitations", () => {
    const email = renderEmail("fi", samples[2]!);
    expect(email.text).toContain("ovihenkilökunta");
    expect(email.text).not.toContain("door_staff");
  });

  it("includes the reviewer's note when there is one", () => {
    expect(renderEmail("en", samples[4]!).text).toContain("Note from the CynSeat team: No");
    expect(renderEmail("en", samples[3]!).text).not.toContain("Note from");
  });

  it("escapes user-supplied values in HTML but not in text", () => {
    const email = renderEmail("en", {
      template: "orgInvitation",
      data: {
        inviter: `<script>alert(1)</script>`,
        organization: `A & B "Co"`,
        role: "member",
        url: "https://x.test/i?a=1&b=2",
      },
    });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).toContain("A &amp; B &quot;Co&quot;");
    expect(email.html).toContain('href="https://x.test/i?a=1&amp;b=2"');
    expect(email.text).toContain(`A & B "Co"`);
  });
});

describe("toEmailLocale", () => {
  it("falls back to English", () => {
    expect(toEmailLocale("tr")).toBe("tr");
    expect(toEmailLocale("de")).toBe("en");
    expect(toEmailLocale(undefined)).toBe("en");
  });
});
