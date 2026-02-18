import 'package:flutter/material.dart';
import '../../domain/entities/book.dart';
import '../../domain/usecases/list_books_usecase.dart';

/// Provider for catalog operations (book listing, viewing)
class CatalogProvider with ChangeNotifier {
  final ListBooksUseCase _listBooksUseCase;

  bool _isLoading = false;
  String? _error;
  List<Book> _books = [];

  CatalogProvider(this._listBooksUseCase);

  // Getters
  bool get isLoading => _isLoading;
  String? get error => _error;
  List<Book> get books => _books;

  /// Load all books from the catalog
  Future<void> loadBooks() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _books = await _listBooksUseCase.call();
      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Clear error message
  void clearError() {
    _error = null;
    notifyListeners();
  }

  /// Refresh books (pull-to-refresh)
  Future<void> refresh() async {
    await loadBooks();
  }
}
