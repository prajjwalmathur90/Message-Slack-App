import z from "zod";

export const userSignUpSchema = z.object({
  email: z.string().email(),
  username: z.string(),
  password: z.string(),
});
