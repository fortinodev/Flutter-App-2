import '../entities/loan.dart';
import '../repositories/lending_repository.dart';
import '../../../auth/domain/usecases/use_case.dart';

/// Parameters for BorrowBookUseCase
class BorrowBookParams {
  final String isbn;
  final String borrowerId;
  final DateTime dueDate;

  BorrowBookParams({
    required this.isbn,
    required this.borrowerId,
    required this.dueDate,
  });
}

/// Use case for borrowing a book
class BorrowBookUseCase implements UseCase<Map<String, dynamic>, BorrowBookParams> {
  final LendingRepository repository;

  BorrowBookUseCase(this.repository);

  @override
  Future<Map<String, dynamic>> call(BorrowBookParams params) async {
    return await repository.borrowBook(
      isbn: params.isbn,
      borrowerId: params.borrowerId,
      dueDate: params.dueDate,
    );
  }
}
