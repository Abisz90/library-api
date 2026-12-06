import type { Repository } from "typeorm";
import type { IUserRepository } from "../../Domain/IUserRepository";
import { User, UserRole } from "../../Domain/User";

/** Az IUserRepository TypeORM-es megvalósítása. */
export class UserRepository implements IUserRepository {
  constructor(private readonly repo: Repository<User>) {}

  // A logikailag törölt felhasználókat a TypeORM automatikusan kiszűri.
  async findById(id: number): Promise<User | null> {
    return this.repo.findOneBy({ id });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.repo.findOneBy({ email });
  }

  // A törölt felhasználókat is nézi, mert az email egyedisége rájuk is vonatkozik.
  async existsByEmail(email: string): Promise<boolean> {
    return this.repo.exists({ where: { email }, withDeleted: true });
  }

  async save(user: User): Promise<User> {
    return this.repo.save(user);
  }

  async updateRole(id: number, role: UserRole): Promise<void> {
    await this.repo.update({ id }, { role });
  }

  async softDelete(id: number): Promise<void> {
    await this.repo.softDelete({ id });
  }
}
