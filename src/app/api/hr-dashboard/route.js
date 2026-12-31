import { executeQuery } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

    const [empRows, attTodayRows, recentAttRows, leaveRows] = await Promise.all([
      executeQuery(
        `SELECT COUNT(*) AS total, COALESCE(SUM(salary), 0) AS total_salary
         FROM employee_profile
         WHERE status = 1 OR status IS NULL`
      ).catch(() => [{ total: 0, total_salary: 0 }]),

      executeQuery(
        `SELECT
           SUM(CASE WHEN LOWER(status) IN ('present', 'p', 'on time', 'half day', 'half-day') THEN 1 ELSE 0 END) AS present_count,
           SUM(CASE WHEN LOWER(status) IN ('absent', 'a', 'leave') THEN 1 ELSE 0 END) AS absent_count
         FROM attendance
         WHERE DATE(attendance_date) = ?`,
        [today]
      ).catch(() => [{ present_count: 0, absent_count: 0 }]),

      executeQuery(
        `SELECT a.employee_id, ep.name, ep.role, a.check_in_time, a.check_out_time, a.status
         FROM attendance a
         LEFT JOIN employee_profile ep ON a.employee_id = ep.id
         ORDER BY a.id DESC
         LIMIT 6`
      ).catch(() => []),

      executeQuery(
        `SELECT l.id, ep.name, l.leave_type, l.created_at, l.status
         FROM leave_requests l
         LEFT JOIN employee_profile ep ON l.employee_id = ep.id
         WHERE LOWER(l.status) = 'pending'
         ORDER BY l.id DESC
         LIMIT 5`
      ).catch(() => []),
    ]);

    const totalEmployees = Number(empRows[0]?.total || 0);
    const totalPayroll = Number(empRows[0]?.total_salary || 0);
    const presentToday = Number(attTodayRows[0]?.present_count || 0);
    const absentToday = Number(attTodayRows[0]?.absent_count || 0);

    return NextResponse.json({
      success: true,
      data: {
        totalEmployees,
        presentToday,
        absentToday,
        totalPayroll,
        pendingLeavesCount: leaveRows.length,
        pendingLeaves: leaveRows.map((l) => ({
          id: l.id,
          name: l.name || "Employee",
          initials: (l.name || "E")
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
          color: "bg-blue-100 text-blue-700",
          time: l.created_at ? new Date(l.created_at).toLocaleDateString("en-IN") : "",
          type: l.leave_type || "Leave",
          status: (l.status || "pending").toLowerCase(),
        })),
        recentActivity: recentAttRows.map((r) => ({
          id: String(r.employee_id || ""),
          name: r.name || "Employee",
          dept: r.role ? `Role ${r.role}` : "Staff",
          clockIn: r.check_in_time
            ? `${r.check_in_time}${r.check_out_time ? ` - ${r.check_out_time}` : ""}`
            : "—",
          status: r.status || "Present",
        })),
      },
    });
  } catch (error) {
    console.error("HR Dashboard API error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
