/// Loan Entity
/// Represents a book loan in the lending system.
class Loan {
  final String loanId;
  final String isbn;
  final String borrowerId;
  final DateTime? borrowedAt;
  final DateTime dueDate;
  final DateTime? returnedAt;
  final LoanStatus status;

  const Loan({
    required this.loanId,
    required this.isbn,
    required this.borrowerId,
    this.borrowedAt,
    required this.dueDate,
    this.returnedAt,
    required this.status,
  });

  bool get isOverdue {
    if (status == LoanStatus.returned) return false;
    return DateTime.now().isAfter(dueDate);
  }

  Loan copyWith({
    String? loanId,
    String? isbn,
    String? borrowerId,
    DateTime? borrowedAt,
    DateTime? dueDate,
    DateTime? returnedAt,
    LoanStatus? status,
  }) {
    return Loan(
      loanId: loanId ?? this.loanId,
      isbn: isbn ?? this.isbn,
      borrowerId: borrowerId ?? this.borrowerId,
      borrowedAt: borrowedAt ?? this.borrowedAt,
      dueDate: dueDate ?? this.dueDate,
      returnedAt: returnedAt ?? this.returnedAt,
      status: status ?? this.status,
    );
  }
}

enum LoanStatus {
  borrowed,
  returned,
  overdue
}
