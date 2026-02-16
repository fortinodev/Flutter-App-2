import { GetActiveLoansbyBorrowerPort, GetActiveLoansbyBorrowerQuery} from '../ports/input/get-active-loans-by-borrower.port'
import { LendingRepositoryPort } from '../ports/output/lending-repository.port';
import { Loan } from '../../domain/loan.aggregate';

export class GetActiveLoansByBorrowerUseCase implements GetActiveLoansbyBorrowerPort {
    constructor(
        private readonly lendingRepository: LendingRepositoryPort
    ) {}

    async execute(query: GetActiveLoansbyBorrowerQuery): Promise<Loan[]> {
        return this.lendingRepository.getActiveLoansByBorrower(query.borrowerId)
    }
}