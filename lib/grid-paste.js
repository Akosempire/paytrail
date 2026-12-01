// Pasting cells copied from Excel or Google Sheets into the items grid.
// Spreadsheets copy as tab-separated rows. Pure, so it's tested.
import { readAmount } from "./paste-items.js";

const isNum = (v) => readAmount(String(v).trim()) != null;
const HEADER = /^(description|item|items|product|service|qty|quantity|unit price|price|rate|amount|total)$/i;

// Is this clipboard text a block of spreadsheet cells?
export const looksLikeCells = (text) => /\t/.test(String(text || ""));

// → [{ description, quantity, price }] starting from the column the paste lands in.
// col: "desc" | "qty" | "price". A header row and a trailing "Total"/"Amount" column are skipped.
export function parseCells(text, col = "desc") {
  const rows = String(text || "").replace(/\r/g, "").split("\n").map((r) => r.split("\t").map((c) => c.trim())).filter((r) => r.some(Boolean));
  if (rows.length && rows[0].every((c) => !c || HEADER.test(c))) rows.shift();
  return rows.map((cells) => {
    if (col === "qty") return { quantity: cells[0], price: cells[1] };
    if (col === "price") return { price: cells[0] };
    // from the description column: first text cell is the description; numbers after it are qty and price
    const [description = "", ...rest] = cells;
    const nums = rest.filter(isNum);
    if (nums.length >= 2) return { description, quantity: nums[0], price: nums[1] }; // a 3rd number (amount) is ignored
    if (nums.length === 1) return { description, price: nums[0] };
    return { description };
  }).map((r) => ({
    ...(r.description !== undefined ? { description: r.description.slice(0, 300) } : {}),
    ...(r.quantity !== undefined && isNum(r.quantity) ? { quantity: String(readAmount(r.quantity)) } : {}),
    ...(r.price !== undefined && isNum(r.price) ? { price: String(readAmount(r.price)) } : {}),
  }));
}
