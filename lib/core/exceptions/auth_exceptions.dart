/// Exception thrown when email confirmation is required after signup
class AuthConfirmationRequiredException implements Exception {
  final String message;
  final String email;

  AuthConfirmationRequiredException(this.message, this.email);

  @override
  String toString() => message;
}
