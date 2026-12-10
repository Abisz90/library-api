export interface CreateLoanDto {
  bookId: number;
}

export interface LoanResponseDto {
  id: number;
  bookTitle: string;
  inventoryCode: string;
  borrowedAt: Date;
  dueDate: Date;
  // Aktív kölcsönzésnél null.
  returnedAt: Date | null;
}
