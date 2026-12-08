// Shared formatters so currency/number output stays consistent across views.

const currencyFormatter = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number | string): string {
  const amount = Number(value);

  return currencyFormatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(value: number | string): string {
  const amount = Number(value);

  return Number.isFinite(amount) ? amount.toLocaleString("th-TH") : "0";
}

export function formatDecimal(value: number | string): string {
  const amount = Number(value);

  return (Number.isFinite(amount) ? amount : 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
