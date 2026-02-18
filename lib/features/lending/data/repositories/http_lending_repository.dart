import 'dart:convert';
import 'package:http/http.dart' as http;
import '../../domain/entities/loan.dart';
import '../../domain/repositories/lending_repository.dart';
import '../models/loan_model.dart';

/// Implementation of [LendingRepository] using HTTP requests.
/// This connects to the microservices backend via API Gateway.
class HttpLendingRepository implements LendingRepository {
  final String baseUrl;
  final http.Client httpClient;

  HttpLendingRepository({
    required this.baseUrl,
    http.Client? httpClient,
  }) : httpClient = httpClient ?? http.Client();

  @override
  Future<Map<String, dynamic>> borrowBook({
    required String isbn,
    required String borrowerId,
    required DateTime dueDate,
  }) async {
    try {
      final requestBody = {
        'isbn': isbn,
        'borrowerId': borrowerId,
        'dueDate': dueDate.toIso8601String(),
      };

      final response = await httpClient.post(
        Uri.parse('$baseUrl/lending/loans'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(requestBody),
      );

      if (response.statusCode == 202 || response.statusCode == 200) {
        final jsonResponse = json.decode(response.body) as Map<String, dynamic>;
        return jsonResponse; // Contains sagaId, status, message
      } else if (response.statusCode == 400) {
        final error = json.decode(response.body);
        throw Exception(error['message'] ?? 'Cannot borrow book');
      } else {
        throw Exception('Failed to borrow book: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error borrowing book: $e');
    }
  }

  @override
  Future<List<Loan>> getActiveLoans(String borrowerId) async {
    try {
      final response = await httpClient.get(
        Uri.parse('$baseUrl/lending/loans?borrowerId=$borrowerId'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final jsonResponse = json.decode(response.body) as Map<String, dynamic>;
        final activeLoans = jsonResponse['activeLoans'] as List<dynamic>;
        
        return activeLoans
            .map((json) => LoanModel.fromJson(json as Map<String, dynamic>).toEntity())
            .toList();
      } else {
        throw Exception('Failed to get active loans: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error getting active loans: $e');
    }
  }

  @override
  Future<void> returnBook(String loanId) async {
    try {
      final response = await httpClient.put(
        Uri.parse('$baseUrl/lending/loans/$loanId/return'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode != 200) {
        throw Exception('Failed to return book: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Error returning book: $e');
    }
  }
}
