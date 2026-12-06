import { Request, Response } from "express";
import { UserService } from "../../Application/UserService";
import { UpdateUserRoleDto } from "../../Communication/dto/UserDto";
import { ensureObject, parseId, validationError } from "../validation";

export class UserController {
  constructor(private readonly userService: UserService) {}

  // PATCH /api/v1/users/:id/role
  updateRole = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id);
    const dto = validateUpdateRole(req.body);
    res.status(200).json(await this.userService.changeRole(id, dto.role));
  };

  // DELETE /api/v1/users/:id
  remove = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id);
    await this.userService.deleteUser(id);
    res.status(204).send();
  };
}

function validateUpdateRole(rawBody: unknown): UpdateUserRoleDto {
  const body = ensureObject(rawBody);
  if (body.role !== "user" && body.role !== "admin") {
    throw validationError(["A 'role' mező értéke 'user' vagy 'admin' lehet."]);
  }
  return { role: body.role };
}
