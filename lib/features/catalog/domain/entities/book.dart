/// Book Entity
/// Represents a book in the catalog.
class Book {
  final String isbn;
  final String title;
  final String author;
  final int availableCopies;
  final int? totalCopies;
  final String? genre;
  final int? publicationYear;

  const Book({
    required this.isbn,
    required this.title,
    required this.author,
    required this.availableCopies,
    this.totalCopies,
    this.genre,
    this.publicationYear,
  });

  Book copyWith({
    String? isbn,
    String? title,
    String? author,
    int? availableCopies,
    int? totalCopies,
    String? genre,
    int? publicationYear,
  }) {
    return Book(
      isbn: isbn ?? this.isbn,
      title: title ?? this.title,
      author: author ?? this.author,
      availableCopies: availableCopies ?? this.availableCopies,
      totalCopies: totalCopies ?? this.totalCopies,
      genre: genre ?? this.genre,
      publicationYear: publicationYear ?? this.publicationYear,
    );
  }
}
