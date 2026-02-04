import 'package:amplify_flutter/amplify_flutter.dart';

/// Handles authentication errors and converts them to user-friendly messages
/// without exposing sensitive information that could lead to user enumeration attacks.
class AuthErrorHandler {
  /// Converts Amplify AuthException to safe user-facing error message
  static String handleAuthException(AuthException exception) {
    // Log the actual error for debugging (would go to logging service in production)
    _logError(exception);

    // Return generic messages to prevent user enumeration
    switch (exception.runtimeType.toString()) {
      case 'UserNotFoundException':
      case 'NotAuthorizedException':
      case 'InvalidPasswordException':
        return 'Invalid email or password. Please try again.';
      
      case 'UsernameExistsException':
        return 'An account with this email already exists.';
      
      case 'InvalidParameterException':
        return 'Invalid input. Please check your information and try again.';
      
      case 'CodeMismatchException':
        return 'Invalid verification code. Please try again.';
      
      case 'ExpiredCodeException':
        return 'Verification code has expired. Please request a new one.';
      
      case 'TooManyRequestsException':
        return 'Too many attempts. Please try again later.';
      
      case 'TooManyFailedAttemptsException':
        return 'Account temporarily locked due to too many failed attempts. Please try again later.';
      
      case 'LimitExceededException':
        return 'Request limit exceeded. Please try again later.';
      
      case 'UserNotConfirmedException':
        return 'Please verify your email before signing in.';
      
      case 'PasswordResetRequiredException':
        return 'Password reset required. Please reset your password.';
      
      case 'NetworkException':
        return 'Network error. Please check your connection and try again.';
      
      default:
        // Generic message for any unhandled exception
        return 'An error occurred. Please try again later.';
    }
  }

  /// Private method to log errors for debugging (in production, send to logging service)
  static void _logError(AuthException exception) {
    // In production, this would send to a logging service like CloudWatch, Sentry, etc.
    // For now, we just print to console
    safePrint('[AUTH ERROR] ${exception.runtimeType}: ${exception.message}');
  }

  /// Handles generic exceptions
  static String handleGenericException(Exception exception) {
    _logGenericError(exception);
    return 'An unexpected error occurred. Please try again.';
  }

  /// Private method to log generic errors
  static void _logGenericError(Exception exception) {
    safePrint('[GENERIC ERROR] ${exception.runtimeType}: ${exception.toString()}');
  }
}
