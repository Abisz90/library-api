import type { Loan } from "../../Domain/Loan";
import { LoanResponseDto } from "../dto/LoanDto";

export const LoanMapper = {
  // A könyv címét és a példány leltári számát egy lapos válaszobjektumba fűzi össze.
  toResponseDto(loan: Loan): LoanResponseDto {
    return {
      id: loan.id,
      bookTitle: loan.copy.book.title,
      inventoryCode: loan.copy.inventoryCode,
      borrowedAt: loan.borrowedAt,
      dueDate: loan.dueDate,
      returnedAt: loan.returnedAt,
    };
  },

  toResponseDtoList(loans: Loan[]): LoanResponseDto[] {
    return loans.map((loan) => LoanMapper.toResponseDto(loan));
  },
};
