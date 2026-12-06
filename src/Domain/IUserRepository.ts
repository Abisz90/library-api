import type { User, UserRole } from "./User";

/** A User repository szerződése (megvalósítás: Infrastructure/repositories/UserRepository). */
export interface IUserRepository {
  findById(id: number): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  existsByEmail(email: string): Promise<boolean>;
  save(user: User): Promise<User>;
  updateRole(id: number, role: UserRole): Promise<void>;
  softDelete(id: number): Promise<void>;
}
