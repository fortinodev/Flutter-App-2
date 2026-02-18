import 'dart:convert';
import 'package:http/http.dart' as http;
import '../../domain/entities/book.dart';
import '../../domain/repositories/catalog_repository.dart';
import '../models/book_model.dart';

/// Implementation of [CatalogRepository] using HTTP requests.
/// This connects to the microservices backend via API Gateway.
class HttpCatalogRepository implements CatalogRepository {
  final String baseUrl;
  final http.Client httpClient;

  HttpCatalogRepository({
    required this.baseUrl,
    http.Client? httpClient,
  }) : httpClient = httpClient ?? http.Client();

  @override
Future<List<Book>> listBooks() async {
  try {
    final response = await httpClient.get(
      Uri.parse('$baseUrl/catalog/books'),
      headers: {'Content-Type': 'application/json'},
    );

    if (response.statusCode == 200) {
      // 1. Decodificas el mapa principal
      final Map<String, dynamic> jsonResponse = json.decode(response.body);
      
      // 2. Extraes la lista de la propiedad 'data'
      final List<dynamic> jsonList = jsonResponse['data'] as List<dynamic>;
      
      return jsonList
          .map((json) => BookModel.fromJson(json as Map<String, dynamic>).toEntity())
          .toList();
    } else {
      throw Exception('Failed to load books: ${response.statusCode}');
    }
  } catch (e) {
    throw Exception('Error fetching books: $e');
  }
}


  @override
  Future<Book?> getBook(String isbn) async {
    try {
      final response = await httpClient.get(
        Uri.parse('$baseUrl/catalog/books/$isbn'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final json = jsonDecode(response.body) as Map<String, dynamic>;
        return BookModel.fromJson(json).toEntity();
      } else if (response.statusCode == 404) {
        return null; // Book not found
      } else {
        throw Exception('Failed to get book: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error getting book: $e');
    }
  }

  @override
  Future<Book> addBook({
    required String isbn,
    required String title,
    required String author,
    required int totalCopies,
    String? genre,
    int? publicationYear,
  }) async {
    try {
      final requestBody = {
        'isbn': isbn,
        'title': title,
        'author': author,
        'totalCopies': totalCopies,
        if (genre != null) 'genre': genre,
        if (publicationYear != null) 'publicationYear': publicationYear,
      };

      final response = await httpClient.post(
        Uri.parse('$baseUrl/catalog/books'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(requestBody),
      );

      if (response.statusCode == 201 || response.statusCode == 200) {
        final jsonResponse = json.decode(response.body) as Map<String, dynamic>;
        return BookModel.fromJson(jsonResponse).toEntity();
      } else {
        throw Exception('Failed to add book: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error adding book: $e');
    }
  }

  @override
  Future<Book> updateBook({
    required String isbn,
    String? title,
    String? author,
    int? totalCopies,
    String? genre,
    int? publicationYear,
  }) async {
    try {
      final requestBody = <String, dynamic>{
        if (title != null) 'title': title,
        if (author != null) 'author': author,
        if (totalCopies != null) 'totalCopies': totalCopies,
        if (genre != null) 'genre': genre,
        if (publicationYear != null) 'publicationYear': publicationYear,
      };

      final response = await httpClient.put(
        Uri.parse('$baseUrl/catalog/books/$isbn'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(requestBody),
      );

      if (response.statusCode == 200) {
        final jsonResponse = json.decode(response.body) as Map<String, dynamic>;
        return BookModel.fromJson(jsonResponse).toEntity();
      } else {
        throw Exception('Failed to update book: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error updating book: $e');
    }
  }
}
