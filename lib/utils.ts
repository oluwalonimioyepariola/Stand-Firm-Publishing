import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trim() + "…";
}

export const ORDER_STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: "Pending", color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  PROCESSING: { label: "Processing", color: "#3b82f6", bg: "rgba(59,130,246,0.1)" },
  DELIVERED: { label: "Delivered", color: "#10b981", bg: "rgba(16,185,129,0.1)" },
  CANCELLED: { label: "Cancelled", color: "#ef4444", bg: "rgba(239,68,68,0.1)" },
};

export const BOOK_CATEGORIES = [
  "Faith & Devotion",
  "Discipleship",
  "Spiritual Growth",
  "Leadership",
  "Prayer",
  "Christian Living",
];
