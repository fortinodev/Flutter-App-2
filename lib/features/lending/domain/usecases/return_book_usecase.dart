import '../repositories/lending_repository.dart';

/// Use case for returning a borrowed book
class ReturnBookUseCase {
  final LendingRepository repository;

  ReturnBookUseCase(this.repository);

  Future<void> call(String loanId) async {
    return await repository.returnBook(loanId);
  }
}
