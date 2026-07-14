export function SummaryCard({ label, amount, tone = "neutral" }: { label: string; amount: string; tone?: "neutral" | "positive" | "negative" }) {
  return <article className={`summary ${tone}`}><span>{label}</span><strong>₹{Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></article>;
}
