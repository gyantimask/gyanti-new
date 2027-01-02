import { redirect } from "next/navigation";

export default function MonthlySummaryRedirect() {
  redirect("/attendance/all");
}
