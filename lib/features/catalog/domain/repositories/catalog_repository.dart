import '../entities/book.dart';

/// Abstract repository for catalog operations
/// Provides an interface for book catalog data handling.
abstract class CatalogRepository {
  /// Get all books in the catalog
  Future<List<Book>> listBooks();

  /// Get a specific book by ISBN
  Future<Book?> getBook(String isbn);

  /// Add a new book to the catalog (admin operation)
  Future<Book> addBook({
    required String isbn,
    required String title,
    required String author,
    required int totalCopies,
    String? genre,
    int? publicationYear,
  });

  /// Update book information (admin operation)
  Future<Book> updateBook({
    required String isbn,
    String? title,
    String? author,
    int? totalCopies,
    String? genre,
    int? publicationYear,
  });
}
