import { round, sum, ratio, days, money, metric, notice } from "./lib.mjs";
export const config = {
  slug: "proposal-followup-planner",
  title: "Proposal Follow-Up Planner",
  description: "Keep proposal follow-ups timely, specific, and respectful.",
  scope:
    "A local planning workspace. Review suggestions before acting; no automatic messages or financial transactions.",
  method:
    "A follow-up is due on or before the report date only when the proposal is open, contact is permitted, and the attempt limit has not been reached. Drafts are never sent automatically.",
  port: 4415,
  asOf: "2026-11-15",
  fields: [
    {
      key: "name",
      label: "Customer / business name",
      type: "text",
    },
    {
      key: "email",
      label: "Customer email",
      type: "email",
    },
    {
      key: "owner",
      label: "Owner",
      type: "text",
    },
    {
      key: "amount",
      label: "Amount",
      type: "number",
      min: 0,
      max: 100000000,
    },
    {
      key: "sent",
      label: "Proposal sent",
      type: "date",
    },
    {
      key: "nextDate",
      label: "Next follow-up",
      type: "date",
    },
    {
      key: "attempts",
      label: "Follow-ups already made",
      type: "number",
      min: 0,
      max: 100,
      integer: true,
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      options: ["open", "won", "lost", "paused"],
    },
    {
      key: "consent",
      label: "Permission to follow up",
      type: "boolean",
    },
    {
      key: "context",
      label: "Relevant proposal context",
      type: "text",
    },
  ],
  settings: [
    {
      key: "currency",
      label: "Currency code (one currency per workspace)",
      type: "text",
      maxLength: 3,
    },
    {
      key: "maxAttempts",
      label: "Maximum follow-ups",
      type: "number",
      min: 0,
      max: 100,
      integer: true,
    },
  ],
  actions: [
    {
      label: "Pause follow-up",
      patch: {
        status: "paused",
      },
      when: {
        status: ["open"],
      },
    },
  ],
  document: false,
};
config.validate = function validate(records) {
  for (const r of records)
    if (r.nextDate < r.sent)
      throw new Error("Next follow-up cannot precede the sent date");
};
export const example = {
  schemaVersion: 1,
  project: "proposal-followup-planner",
  settings: {
    currency: "USD",
    maxAttempts: 3,
  },
  records: [
    {
      id: "proposal-1",
      name: "Maple Studio",
      email: "buyer@example.com",
      owner: "Amina",
      amount: 3000,
      sent: "2026-11-05",
      nextDate: "2026-11-14",
      attempts: 1,
      status: "open",
      consent: true,
      context: "the customer portal proposal",
    },
    {
      id: "proposal-2",
      name: "River Foods",
      email: "team@example.com",
      owner: "Bilal",
      amount: 1500,
      sent: "2026-11-01",
      nextDate: "2026-11-12",
      attempts: 3,
      status: "open",
      consent: true,
      context: "the inventory dashboard",
    },
  ],
};
export function analyze(records, s, asOf) {
  const due = records.filter(
    (r) =>
      r.status === "open" &&
      r.consent &&
      r.attempts < s.maxAttempts &&
      r.nextDate <= asOf,
  );
  return {
    metrics: [
      metric("Follow-ups due", due.length),
      metric(
        "Due proposal value",
        money(sum(due.map((r) => r.amount))),
        s.currency,
      ),
      metric(
        "At attempt limit",
        records.filter(
          (r) => r.status === "open" && r.attempts >= s.maxAttempts,
        ).length,
      ),
    ],
    notices: [],
    columns: ["Customer", "Owner", "Due", "Status", "Draft / next step"],
    rows: records.map((r) => ({
      id: r.id,
      Customer: r.name,
      Owner: r.owner,
      Due: r.nextDate,
      Status: r.status,
      "Draft / next step": due.some((d) => d.id === r.id)
        ? `Hello ${r.name}, would a short review of ${r.context} help with your decision? Please let us know your preferred next step.`
        : !r.consent
          ? "Do not contact"
          : r.attempts >= s.maxAttempts
            ? "Attempt limit reached; review or pause"
            : "No follow-up due",
    })),
  };
}
