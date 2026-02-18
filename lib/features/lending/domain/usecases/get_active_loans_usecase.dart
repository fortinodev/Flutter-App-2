import '../entities/loan.dart';
import '../repositories/lending_repository.dart';

/// Use case for getting active loans of a borrower
class GetActiveLoansUseCase {
  final LendingRepository repository;

  GetActiveLoansUseCase(this.repository);

  Future<List<Loan>> call(String borrowerId) async {
    return await repository.getActiveLoans(borrowerId);
  }
}
