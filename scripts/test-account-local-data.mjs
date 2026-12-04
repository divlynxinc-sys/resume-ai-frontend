import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const { outputFiles: [bundle] } = await build({
  stdin: {
    contents: [
      'export * from "./src/services/notifications";',
      'export * from "./src/components/modal/resume-builder.helpers";',
    ].join("\n"),
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
  },
  bundle: true, format: "esm", write: false,
});
const entries = new Map();
globalThis.localStorage = {
  getItem: (key) => entries.get(key) ?? null,
  setItem: (key, value) => entries.set(key, value),
  removeItem: (key) => entries.delete(key),
};
globalThis.window = new EventTarget();
const service = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));

localStorage.setItem("jobsynk.notifications", JSON.stringify([{ title: "Unowned announcement" }]));
localStorage.setItem("resume-draft:7", JSON.stringify({ resume: { name: "Unowned" } }));
assert.deepEqual(service.getNotificationState("account-1"), { items: [], unread: 0 });
assert.equal(service.readResumeDraft("account-1", 7), null);
service.addResumeCreatedNotification("account-1", "blank");
service.addResumeCreatedNotification("account-2", "complete");
service.writeResumeDraft("account-1", 7, { resume: { name: "First account" }, templateSlug: "classic-professional" });
service.writeResumeDraft("account-2", 7, { resume: { name: "Second account" }, templateSlug: "modern-minimal" });

assert.equal(service.getNotificationState(undefined).unread, 0);
assert.equal(service.readResumeDraft(undefined, 7), null);
assert.equal(service.getNotificationState("account-1").items[0].title, "Resume draft created");
assert.equal(service.getNotificationState("account-2").items[0].title, "Resume created");
assert.equal(service.readResumeDraft("account-1", 7).resume.name, "First account");
assert.equal(service.readResumeDraft("account-2", 7).resume.name, "Second account");
service.markNotificationsRead("account-1");
assert.equal(service.getNotificationState("account-1").unread, 0);
assert.equal(service.getNotificationState("account-2").unread, 1);
service.clearNotifications("account-1");
service.removeResumeDraft("account-1", 7);
assert.deepEqual(service.getNotificationState("account-1"), { items: [], unread: 0 });
assert.equal(service.readResumeDraft("account-1", 7), null);
assert.equal(service.getNotificationState("account-2").unread, 1);
assert.equal(service.readResumeDraft("account-2", 7).resume.name, "Second account");

console.log("PASS notification and resume draft data is isolated for two accounts sharing resume ID 7");
