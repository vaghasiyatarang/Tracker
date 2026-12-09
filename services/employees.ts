import { backend } from "@/lib/api/client";
import type { AttendanceQuery } from "@/types/attendance";
import type {
  AddEmployeesBody,
  AddEmployeesResponse,
  EmployeeDetails,
  EmployeeList,
  ListEmployeesQuery,
  UpdateEmployeeBody,
  UpdateEmployeeResponse,
} from "@/types/employee";

// Admin only
export const employeesService = {
  // Add employees by email (creates pending invitations)
  add: (body: AddEmployeesBody) =>
    backend<AddEmployeesResponse>("/employees", { method: "POST", body }),

  // List, search, filter, sort and paginate
  list: (query?: ListEmployeesQuery) =>
    backend<EmployeeList>("/employees", { query }),

  // Details, working hours summary and attendance records
  get: (id: string, query?: AttendanceQuery) =>
    backend<EmployeeDetails>(`/employees/${id}`, { query }),

  // Rename, activate / deactivate, or revoke a pending invitation
  update: (id: string, body: UpdateEmployeeBody) =>
    backend<UpdateEmployeeResponse>(`/employees/${id}`, { method: "PATCH", body }),
};
