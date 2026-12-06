import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Loan } from "./Loan";

export type UserRole = "user" | "admin";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 100 })
  name: string;

  @Column({ type: "varchar", length: 255, unique: true })
  email: string;

  @Column({ name: "password_hash", type: "varchar", length: 255 })
  passwordHash: string;

  @Column({ type: "varchar", length: 20, default: "user" })
  role: UserRole;

  @CreateDateColumn({ name: "created_at", type: "timestamp" })
  createdAt: Date;

  @DeleteDateColumn({ name: "deleted_at", type: "timestamp", nullable: true })
  deletedAt: Date | null;

  @OneToMany(() => Loan, (loan) => loan.user)
  loans: Loan[];

  // Regisztrációval mindig "user" szerepkörű fiók jön létre.
  static register(name: string, email: string, passwordHash: string): User {
    const user = new User();
    user.name = name;
    user.email = email;
    user.passwordHash = passwordHash;
    user.role = "user";
    return user;
  }

  isAdmin(): boolean {
    return this.role === "admin";
  }
}
