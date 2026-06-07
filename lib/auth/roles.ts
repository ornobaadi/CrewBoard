export type UserRole = "admin" | "project_manager" | "team_member";

export const can = {
  createProject: (role: UserRole) => ["admin", "project_manager"].includes(role),
  deleteProject: (role: UserRole) => role === "admin",
  assignTask: (role: UserRole) => ["admin", "project_manager"].includes(role),
  updateTask: (role: UserRole) => true, // all roles can update tasks, restricted by assignment in database RLS
  addMember: (role: UserRole) => ["admin", "project_manager"].includes(role),
};
