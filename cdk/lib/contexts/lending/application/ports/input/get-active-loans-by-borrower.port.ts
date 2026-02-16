import { Loan } from '../../../domain/loan.aggregate'

export interface GetActiveLoansbyBorrowerQuery {
    borrowerId: string;
}

export interface GetActiveLoansbyBorrowerPort {
    execute(query: GetActiveLoansbyBorrowerQuery): Promise<Loan[]>;
}