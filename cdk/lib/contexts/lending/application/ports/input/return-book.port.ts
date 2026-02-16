import { Loan } from '../../../domain/loan.aggregate'

// Command only contains user input
export interface ReturnBookCommand {
    loanId: string; // Only field client provides
}

export interface ReturnBookPort {
    execute(command: ReturnBookCommand): Promise<Loan>
}