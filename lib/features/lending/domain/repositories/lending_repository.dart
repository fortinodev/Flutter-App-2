import '../entities/loan.dart';

/// Abstract repository for lending operations
/// Provides an interface for book lending data handling.
abstract class LendingRepository {
  /// Borrow a book (initiates Saga)
  Future<Map<String, dynamic>> borrowBook({
    required String isbn,
    required String borrowerId,
    required DateTime dueDate,
  });

  /// Get active loans for a borrower
  Future<List<Loan>> getActiveLoans(String borrowerId);

  /// Return a book
  Future<void> returnBook(String loanId);
}
