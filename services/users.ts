import { backend } from "@/lib/api/client";
import type { Profile } from "@/types/auth";

export const usersService = {
  getProfile: () => backend<Profile>("/users/profile"),
};
