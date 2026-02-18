import 'package:flutter/material.dart';
import '../../domain/entities/loan.dart';
import '../../domain/usecases/borrow_book_usecase.dart';
import '../../domain/usecases/get_active_loans_usecase.dart';
import '../../domain/usecases/return_book_usecase.dart';

/// Provider for lending operations (borrowing, viewing loans)
class LendingProvider with ChangeNotifier {
  final BorrowBookUseCase _borrowBookUseCase;
  final GetActiveLoansUseCase _getActiveLoansUseCase;
  final ReturnBookUseCase _returnBookUseCase;

  bool _isLoading = false;
  bool _isBorrowing = false;
  bool _isReturning = false;
  String? _error;
  List<Loan> _activeLoans = [];
  String? _lastSagaId;

  LendingProvider(
    this._borrowBookUseCase,
    this._getActiveLoansUseCase,
    this._returnBookUseCase,
  );

  // Getters
  bool get isLoading => _isLoading;
  bool get isBorrowing => _isBorrowing;
  bool get isReturning => _isReturning;
  String? get error => _error;
  List<Loan> get activeLoans => _activeLoans;
  String? get lastSagaId => _lastSagaId;

  /// Borrow a book (initiates Saga)
  Future<bool> borrowBook({
    required String isbn,
    required String borrowerId,
    required DateTime dueDate,
  }) async {
    _isBorrowing = true;
    _error = null;
    notifyListeners();

    try {
      final result = await _borrowBookUseCase.call(
        BorrowBookParams(
          isbn: isbn,
          borrowerId: borrowerId,
          dueDate: dueDate,
        ),
      );

      _lastSagaId = result['sagaId'] as String?;
      _isBorrowing = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      _isBorrowing = false;
      notifyListeners();
      return false;
    }
  }

  /// Load active loans for a borrower
  Future<void> loadActiveLoans(String borrowerId) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _activeLoans = await _getActiveLoansUseCase.call(borrowerId);
      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Refresh active loans
  Future<void> refresh(String borrowerId) async {
    await loadActiveLoans(borrowerId);
  }

  /// Return a book
  Future<bool> returnBook(String loanId, String borrowerId) async {
    _isReturning = true;
    _error = null;
    notifyListeners();

    try {
      await _returnBookUseCase.call(loanId);
      _isReturning = false;
      
      // Refresh active loans after return
      await loadActiveLoans(borrowerId);
      
      return true;
    } catch (e) {
      _error = e.toString();
      _isReturning = false;
      notifyListeners();
      return false;
    }
  }

  /// Clear error message
  void clearError() {
    _error = null;
    notifyListeners();
  }
}
