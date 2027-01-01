// Local preview only: a made-up year for the demo business (Adeyemi Studio).
export function demoYearInput(year) {
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const people = [["Chioma Obi", "Obi Foods Ltd"], ["Emeka Nwosu", "Kora Logistics"], ["Aisha Bello", "Bloom Skincare"], ["Tunde Bakare", ""], ["Ngozi Eze", "Eze & Sons"], ["Femi Olatunji", "Lagos Bites"], ["Zainab Musa", "Musa Textiles"], ["Kemi Adeyemi", ""], ["Chidi Okafor", "Okafor Motors"], ["Bola Ajayi", "Ajayi Events"], ["Sade Lawal", "Lawal Pharmacy"], ["Ifeoma Uche", ""]];
  const items = [["Brand identity package", 45000000], ["Social media design, monthly", 15000000], ["Product photography, half day", 8500000], ["Website landing page", 60000000], ["Flyer design", 2500000], ["Motion graphics, 30s", 35000000]];
  const weight = [2, 2, 3, 3, 4, 4, 5, 6, 5, 7, 8, 9];
  const docs = [], payments = [], activity = [];
  let n = 0;
  weight.forEach((w, m) => {
    for (let k = 0; k < w * 2; k++) {
      const [name, company] = n % 4 === 0 ? people[0] : pick(people);
      const kind = r() < 0.4 ? "quote" : "invoice";
      const sent = new Date(Date.UTC(year, m, 1 + Math.floor(r() * 27), 8 + Math.floor(r() * 9), Math.floor(r() * 60)));
      const its = Array.from({ length: 1 + Math.floor(r() * 2) }, () => { const [d, p] = pick(items); return { description: d, quantity: 1 + Math.floor(r() * 2), unit_price_minor: p }; });
      const total = its.reduce((t, i) => t + i.quantity * i.unit_price_minor, 0);
      const doc = { id: `d${n}`, kind, number: `${kind === "quote" ? "QT" : "INV"}-${String(++n).padStart(4, "0")}`, status: "sent", customer_id: `c-${name}`, customer_name: name, customer_company: company, currency: "NGN", total_minor: total, sent_at: sent.toISOString(), items: its, costs_minor: Math.round(total * 0.38) };
      if (kind === "quote" && r() < 0.62) { doc.accepted_at = new Date(sent.getTime() + 86400_000).toISOString(); doc.status = "accepted"; }
      if (kind === "invoice" && r() < 0.8) {
        const wait = r() < 0.15 ? 90 * 60_000 : (1 + r() * 9) * 86400_000;
        const paid = new Date(Math.min(sent.getTime() + wait, Date.UTC(year, 11, 31, 20)));
        doc.paid_at = paid.toISOString(); doc.status = "paid";
        payments.push({ amount_minor: total, currency: "NGN", paid_at: doc.paid_at, document_id: doc.id, doc: { customer_id: doc.customer_id, customer_name: name, customer_company: company, sent_at: doc.sent_at } });
      }
      docs.push(doc);
      activity.push({ action: "document.sent", detail: { channel: pick(["whatsapp", "whatsapp", "email", "link"]) } });
      for (let v = 0; v < 1 + Math.floor(r() * 3); v++) activity.push({ action: "document.viewed", detail: {} });
    }
  });
  payments.push({ amount_minor: 120000, currency: "USD", paid_at: new Date(Date.UTC(year, 8, 12)).toISOString(), document_id: null, doc: null });
  return { docs, payments, activity, newCustomers: 9, receipts: payments.length, reminders: 14, businessCreatedAt: new Date(Date.UTC(year, 0, 6)).toISOString() };
}
