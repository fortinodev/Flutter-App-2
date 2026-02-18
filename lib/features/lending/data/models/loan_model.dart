import '../../domain/entities/loan.dart';

/// Data Transfer Object for Loan
/// Handles serialization/deserialization for API communication
class LoanModel extends Loan {
  const LoanModel({
    required super.loanId,
    required super.isbn,
    required super.borrowerId,
    super.borrowedAt,
    required super.dueDate,
    super.returnedAt,
    required super.status,
  });

  /// Create LoanModel from JSON (API response)
  factory LoanModel.fromJson(Map<String, dynamic> json) {
    return LoanModel(
      loanId: json['loanId'] as String,
      isbn: json['isbn'] as String,
      borrowerId: json['borrowerId'] as String,
      borrowedAt: json['borrowedAt'] != null 
          ? DateTime.parse(json['borrowedAt'] as String) 
          : null,
      dueDate: DateTime.parse(json['dueDate'] as String),
      returnedAt: json['returnedAt'] != null 
          ? DateTime.parse(json['returnedAt'] as String) 
          : null,
      status: _statusFromString(json['status'] as String),
    );
  }

  /// Convert LoanModel to JSON (API request)
  Map<String, dynamic> toJson() {
    return {
      'loanId': loanId,
      'isbn': isbn,
      'borrowerId': borrowerId,
      if (borrowedAt != null) 'borrowedAt': borrowedAt!.toIso8601String(),
      'dueDate': dueDate.toIso8601String(),
      if (returnedAt != null) 'returnedAt': returnedAt!.toIso8601String(),
      'status': _statusToString(status),
    };
  }

  /// Convert to domain entity
  Loan toEntity() {
    return Loan(
      loanId: loanId,
      isbn: isbn,
      borrowerId: borrowerId,
      borrowedAt: borrowedAt,
      dueDate: dueDate,
      returnedAt: returnedAt,
      status: status,
    );
  }

  static LoanStatus _statusFromString(String status) {
    switch (status.toUpperCase()) {
      case 'BORROWED':
        return LoanStatus.borrowed;
      case 'RETURNED':
        return LoanStatus.returned;
      case 'OVERDUE':
        return LoanStatus.overdue;
      default:
        return LoanStatus.borrowed;
    }
  }

  static String _statusToString(LoanStatus status) {
    switch (status) {
      case LoanStatus.borrowed:
        return 'BORROWED';
      case LoanStatus.returned:
        return 'RETURNED';
      case LoanStatus.overdue:
        return 'OVERDUE';
    }
  }
}
