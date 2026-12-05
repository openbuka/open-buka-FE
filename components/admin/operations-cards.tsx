import { BookOpen, Package, Truck } from "lucide-react";
import type { AdminInsights } from "@/lib/admin-insights";
import styles from "./operations-cards.module.css";

const count = new Intl.NumberFormat("en-NG");

export function OperationsCards({ insights }: { insights: AdminInsights }) {
  const cards = [
    {
      title: "Kitchen inventory",
      icon: Package,
      total: insights.stockItemCount,
      label: "Tracked stock items",
      details: [
        { label: "Low stock", value: insights.lowStockCount },
        { label: "Out of stock", value: insights.outOfStockCount },
      ],
    },
    {
      title: "Supply partners",
      icon: Truck,
      total: insights.activePartnerCount,
      label: "Active partners",
      details: [
        { label: "Suppliers", value: insights.supplierCount },
        { label: "Resale partners", value: insights.resalePartnerCount },
      ],
    },
    {
      title: "Public menus",
      icon: BookOpen,
      total: insights.publishedDishCount,
      label: "Dishes on published menus",
      details: [
        { label: "Available", value: insights.availableDishCount },
        {
          label: "Unavailable",
          value: insights.publishedDishCount - insights.availableDishCount,
        },
      ],
    },
  ];

  return (
    <div className={styles.cards}>
      {cards.map(({ title, icon: Icon, total, label, details }) => (
        <article key={title} className={styles.card}>
          <header>
            <Icon size={18} aria-hidden="true" />
            <h3>{title}</h3>
          </header>
          <dl className={styles.total}>
            <dt>{label}</dt>
            <dd>{count.format(total)}</dd>
          </dl>
          <dl className={styles.details}>
            {details.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{count.format(value)}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  );
}
