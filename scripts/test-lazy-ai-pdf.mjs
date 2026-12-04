import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

for (const path of ["/cover-letter", "/hr-email-drafts", "/qa-answers"]) {
  await withApp((method, route) => {
    if (method === "GET" && route === "/settings/account/summary") {
      return { body: { current_plan: "Monthly", credits_remaining: 0 } };
    }
  }, async ({ page, go }) => {
    await page.evaluateOnNewDocument(() => {
      sessionStorage.setItem("cl_letter", "Local QA cover letter.");
      sessionStorage.setItem("hr_output", "Subject: Local QA request\n\nLocal QA email.");
      sessionStorage.setItem("qa_output", "Q: What did you build?\nA: An example.");
    });
    const pdfRequests = [];
    page.on("request", (request) => {
      if (/\/html2pdf(?:-|\.js)/i.test(new URL(request.url()).pathname)) pdfRequests.push(request.url());
    });
    await go(path);
    const download = await page.waitForFunction(() => [...document.querySelectorAll("button")]
      .find((button) => !button.disabled && button.innerText.trim() === "Download"));
    assert.equal(pdfRequests.length, 0, `${path} eagerly loaded the PDF library`);
    await download.asElement().click();
    const pdf = await page.waitForFunction(() => [...document.querySelectorAll("button")]
      .find((button) => /^PDF(?: \(\.pdf\))?$/.test(button.innerText.trim())));
    const request = page.waitForRequest((req) => /\/html2pdf(?:-|\.js)/i.test(new URL(req.url()).pathname));
    await pdf.asElement().click();
    await request;
    assert.equal(pdfRequests.length, 1);
  });
}

console.log("PASS all three AI tools load the PDF library only on PDF export");
