import { z } from "zod";

export const projectSchema = z.object({
  name: z.string().min(2, "Project name must be at least 2 characters"),
  description: z.string().optional().or(z.literal("")),
  deadline: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (date) => !date || new Date(date) >= new Date(new Date().toDateString()),
      { message: "Please select a valid deadline (today or future)." }
    ),
  status: z.enum(["active", "completed", "on_hold"]).default("active"),
});

export type ProjectInput = z.infer<typeof projectSchema>;
