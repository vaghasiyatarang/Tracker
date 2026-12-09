import { PlaceholderPage } from "@/components/PlaceholderPage";
import EmployeeAttendanceClient from "./EmployeeAttendanceClient";

export const instant = false;

export default function EmployeeAttendancePage() {
  return (
    // <PlaceholderPage
    //   title="Attendance History"
    //   description="Placeholder. Will use attendanceService.getHistory()."
    // />

    <EmployeeAttendanceClient />
  );
}
