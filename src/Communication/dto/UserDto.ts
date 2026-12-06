import type { UserRole } from "../../Domain/User";

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface UpdateUserRoleDto {
  role: UserRole;
}

export interface UserResponseDto {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

// Sikeres bejelentkezés válasza: a JWT és a bejelentkezett felhasználó adatai.
export interface LoginResponseDto {
  token: string;
  user: UserResponseDto;
}
