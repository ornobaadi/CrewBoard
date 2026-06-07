import { z } from "zod";

export const taskSchema = z.object({
  title: z.string().min(1, "Task title is required"),
  project_id: z.string().uuid("Invalid project ID"),
  assigned_to: z
    .string()
    .uuid("Invalid user ID")
    .optional()
    .or(z.literal(""))
    .or(z.null()),
  due_date: z
    .string()
    .optional()
    .or(z.literal(""))
    .or(z.null())
    .refine(
      (date) => !date || new Date(date) >= new Date(new Date().toDateString()),
      { message: "Please select a valid deadline (today or future)." }
    ),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  status: z.enum(["todo", "in_progress", "completed"]).default("todo"),
  description: z.string().optional().or(z.literal("")),
});

export type TaskInput = z.infer<typeof taskSchema>;
