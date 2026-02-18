import '../../domain/entities/book.dart';

/// Data Transfer Object for Book
/// Handles serialization/deserialization for API communication
class BookModel extends Book {
  const BookModel({
    required super.isbn,
    required super.title,
    required super.author,
    required super.availableCopies,
    super.totalCopies,
    super.genre,
    super.publicationYear,
  });

  /// Create BookModel from JSON (API response)
  factory BookModel.fromJson(Map<String, dynamic> json) {
    return BookModel(
      isbn: json['isbn'] as String,
      title: json['title'] as String,
      author: json['author'] as String,
      availableCopies: json['availableCopies'] as int,
      totalCopies: json['totalCopies'] as int?,
      genre: json['genre'] as String?,
      publicationYear: json['publicationYear'] as int?,
    );
  }

  /// Convert BookModel to JSON (API request)
  Map<String, dynamic> toJson() {
    return {
      'isbn': isbn,
      'title': title,
      'author': author,
      'availableCopies': availableCopies,
      if (totalCopies != null) 'totalCopies': totalCopies,
      if (genre != null) 'genre': genre,
      if (publicationYear != null) 'publicationYear': publicationYear,
    };
  }

  /// Convert to domain entity
  Book toEntity() {
    return Book(
      isbn: isbn,
      title: title,
      author: author,
      availableCopies: availableCopies,
      totalCopies: totalCopies,
      genre: genre,
      publicationYear: publicationYear,
    );
  }
}
