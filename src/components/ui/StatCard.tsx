import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
  accent?: "rose" | "sage" | "amber" | "plum";
}

export default function StatCard({ label, value, note, icon: Icon, accent = "rose" }: StatCardProps) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon--${accent}`}>
        <Icon size={19} strokeWidth={1.8} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </article>
  );
}
