import test from "node:test";
import assert from "node:assert/strict";
const { parseCells, looksLikeCells } = await import("../lib/grid-paste.js");

test("rows copied from a spreadsheet become items", () => {
  const t = "Description\tQty\tUnit price\tAmount\nLogo design\t1\t150,000\t150,000\nBusiness cards\t200\t₦75\t15000\n";
  assert.equal(looksLikeCells(t), true);
  assert.deepEqual(parseCells(t), [
    { description: "Logo design", quantity: "1", price: "150000" },
    { description: "Business cards", quantity: "200", price: "75" },
  ]);
});
test("description and price only; pasting into the qty or price column", () => {
  assert.deepEqual(parseCells("Delivery\t3k"), [{ description: "Delivery", price: "3000" }]);
  assert.deepEqual(parseCells("2\t5000\n3\t7.5k", "qty"), [{ quantity: "2", price: "5000" }, { quantity: "3", price: "7500" }]);
  assert.deepEqual(parseCells("5000\n6000", "price"), [{ price: "5000" }, { price: "6000" }]);
  assert.equal(looksLikeCells("one\ntwo"), false, "plain lines go to Paste a list");
});
