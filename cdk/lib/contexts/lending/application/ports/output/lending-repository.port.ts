// Output Port: Interface para persistencia de Loans
import { Loan } from '../../../domain/loan.aggregate'

export interface LendingRepositoryPort {
    save(loan: Loan): Promise<void>;
    getActiveLoansByBorrower(borrowerId: string): Promise<Loan[]>;
    update(loanId: string, updates: Partial<Loan>): Promise<Loan>;
    getLoanById(loanId: string): Promise<Loan | null>;
}