import type { User } from "../../Domain/User";
import { UserResponseDto } from "../dto/UserDto";

export const UserMapper = {
  // A passwordHash és a deletedAt soha nem kerül a válaszba.
  toResponseDto(user: User): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    };
  },
};
