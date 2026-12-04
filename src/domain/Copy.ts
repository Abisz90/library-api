export type CopyStatus = "available" | "borrowed";

export class Copy {
  constructor(
    public readonly id: number | null,
    public readonly inventoryCode: string,
    public status: CopyStatus = "available",
  ) {}

  isAvailable(): boolean {
    return this.status === "available";
  }
}
