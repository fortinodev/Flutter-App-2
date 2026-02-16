// Input Port: Prestar un libro (Command)
import { Loan } from '../../../domain/loan.aggregate'

// Command solo contiene lo que el CLIENTE provee
// El sistema genera: loanId, borrowedAt, status
export interface BorrowBookCommand {
    isbn: string;
    borrowerId: string;
    dueDate: string; // ISO date string
}

export interface BorrowBookPort {
    execute(command: BorrowBookCommand): Promise<Loan>
}