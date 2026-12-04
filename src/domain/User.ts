export type UserRole = "user" | "admin";

export class User {
  constructor(
    public readonly id: number | null,
    public name: string,
    public email: string,
    public passwordHash: string,
    public role: UserRole = "user",
    public readonly createdAt: Date | null = null,
    public deletedAt: Date | null = null,
  ) {}
}
