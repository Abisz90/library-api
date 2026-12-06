import { UserResponseDto } from "../Communication/dto/UserDto";
import { UserMapper } from "../Communication/mappers/UserMapper";
import type { ILoanRepository } from "../Domain/ILoanRepository";
import type { IUserRepository } from "../Domain/IUserRepository";
import { User, UserRole } from "../Domain/User";
import { AppError } from "./errors";

export class UserService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly loanRepository: ILoanRepository,
  ) {}

  async changeRole(id: number, role: UserRole): Promise<UserResponseDto> {
    await this.findExistingUser(id);
    await this.userRepository.updateRole(id, role);
    const updated = await this.findExistingUser(id);
    return UserMapper.toResponseDto(updated);
  }

  async deleteUser(id: number): Promise<void> {
    await this.findExistingUser(id);
    // Üzleti szabály: aktív kölcsönzéssel rendelkező felhasználó nem törölhető.
    if ((await this.loanRepository.countActiveByUserId(id)) > 0) {
      throw new AppError(
        409,
        "USER_HAS_ACTIVE_LOANS",
        "A felhasználó nem törölhető, mert van aktív kölcsönzése.",
      );
    }
    await this.userRepository.softDelete(id);
  }

  private async findExistingUser(id: number): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "A keresett felhasználó nem található.");
    }
    return user;
  }
}
