import '../entities/auth_user.dart';

/// Abstract repository for authentication operations
/// Provides an interface for authentication-related data handling.

abstract class AuthRepository {

  // Sign in user with email and password
  Future<AuthUser> signIn(String email, String password);

  // Sign out the current user
  Future<void> signOut();

  // Get the currently authenticated user
  Future<AuthUser?> getCurrentUser();

  // Sign up a new user with name, email, and password
  Future<AuthUser> signUp(String name, String email, String password);

  // Confirm user's email with a verification code
  Future<void> confirmEmail(String email, String code);

  // Resend email verification code
  Future<void> resendEmailVerificationCode(String email);

  // Confirm login with a 2FA code
  Future<AuthUser> confirmLoginWith2FA(String email, String code);

  // Configure TOTP for the user
  Future<String> configureTOTP();

  // Verify TOTP code and enable it
  Future<void> verifyAndEnableTOTP(String code);

  // Reset user's password
  Future<void> resetPassword(String email);

  // Confirm password reset with code and new password
  Future<void> confirmPasswordReset(String email, String code, String newPassword);
}