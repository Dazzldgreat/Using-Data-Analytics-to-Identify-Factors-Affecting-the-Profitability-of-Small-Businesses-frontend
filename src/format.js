const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});
const compactFormatter = new Intl.NumberFormat("en-NG", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** ₦1,250,000 */
export function naira(value) {
  const number = Number(value) || 0;
  const text = nairaFormatter.format(Math.abs(number));
  const withSymbol = text.includes("₦") ? text : `₦${text.replace(/[^\d.,]/g, "")}`;
  return number < 0 ? `-${withSymbol}` : withSymbol;
}

/** ₦1.3M */
export function nairaCompact(value) {
  const number = Number(value) || 0;
  return `${number < 0 ? "-" : ""}₦${compactFormatter.format(Math.abs(number))}`;
}

export function number(value, digits = 0) {
  return (Number(value) || 0).toLocaleString("en-NG", { maximumFractionDigits: digits });
}

export function percent(value, digits = 1) {
  return `${(Number(value) || 0).toFixed(digits)}%`;
}

export function signed(value, digits = 2) {
  const n = Number(value) || 0;
  return `${n > 0 ? "+" : ""}${n.toFixed(digits)}`;
}

/** Format a factor value according to its unit (naira, people, years). */
export function factorValue(value, unit, compact = false) {
  if (unit === "naira") return compact ? nairaCompact(value) : naira(value);
  if (unit === "years") return `${number(value, 1)} yr${Number(value) === 1 ? "" : "s"}`;
  if (unit === "people") return `${number(value)} staff`;
  return number(value, 2);
}

export function initials(text = "") {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function toCsv(rows, columns) {
  const escape = (value) => {
    if (value === null || value === undefined) return "";
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [columns.map((c) => c.label).join(","), ...rows.map((row) => columns.map((c) => escape(row[c.key])).join(","))].join("\n");
}

export function downloadFile(filename, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿", content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const CSV_TEMPLATE = [
  "name,industry,revenue,expenses,marketing_spend,employees,business_age",
  "Sunrise Stores,Retail,18500000,15200000,650000,6,4",
  "Zenith Consulting,Professional services,24000000,16800000,1200000,9,7",
  "Golden Farms,Agriculture,11000000,9900000,150000,12,3",
].join("\n");
