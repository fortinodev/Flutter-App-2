import 'package:amplify_flutter/amplify_flutter.dart' hide AuthUser;
import '../../domain/repositories/auth_repository.dart';
import '../../domain//entities/auth_user.dart';
import '../models/auth_user_model.dart';
import '../../../../core/constants/app_constants.dart';

/// Implementation of [AuthRepository] using AWS Amplify for authentication.
/// This class handles user authentication operations such as sign-in, sign-up,
/// sign-out, and password management through Amplify's Auth category.
class AmplifyAuthRepository implements AuthRepository {

  @override
  Future <AuthUser> signIn(String email, String password) async {
    
    try {
      SignInResult result = await Amplify.Auth.signIn(
        username: email,
        password: password,
      );

      if (!result.isSignedIn) {
        switch (result.nextStep.signInStep) {
          case AuthSignInStep.confirmSignUp:
            throw Exception('Sign in requires confirmation.');
          case AuthSignInStep.confirmSignInWithTotpMfaCode:
            throw Exception('Sign in requires TOTP MFA code confirmation.');
          default:
            throw Exception('Unsupported sign-in step: ${result.nextStep.signInStep}');
        }
      }

      final currentUser = await getCurrentUser();

      if (currentUser == null) {
        throw Exception('Failed to retrieve user after sign in.');
      }

      return currentUser;

    } on AuthException catch (e) {
      throw Exception('Error during sign in: ${e.message}');
    }
    
  }

  @override
  Future<void> signOut() async {
    try {
      await Amplify.Auth.signOut();
    } on AuthException catch (e) {
      throw Exception('Error during sign out: ${e.message}');
    }
  }

  @override
  Future<AuthUser?> getCurrentUser() async {
    try {
      
      final cognitoUser = await Amplify.Auth.getCurrentUser();
      final attributes = await Amplify.Auth.fetchUserAttributes();

      final model = AuthUserModel(
        id: cognitoUser.userId,
        name: attributes.firstWhere((attr) => attr.userAttributeKey.toString() == 'name').value,
        email: attributes.firstWhere((attr) => attr.userAttributeKey.toString() == 'email').value,
      );

      return model.toEntity();

    } on AuthException catch (e) {
      throw Exception('Error fetching current user: ${e.message}');
    }
  }


  @override
  Future<AuthUser> signUp(String name, String email, String password) async {
    try {
      final result = await Amplify.Auth.signUp(
        username: name, 
        password: password, 
        options: SignUpOptions(
          userAttributes: {
            AuthUserAttributeKey.email: email,
          },
        ));

      if (result.nextStep.signUpStep == AuthSignUpStep.confirmSignUp) {
        throw Exception('Sign up requires confirmation.');
        // Redirect to confirmation flow
      }
      
      final signInResult = await signIn(email, password);

      return signInResult;

    } on AuthException catch (e) {
      throw Exception('Error during sign up: ${e.message}');
    }

  }

  @override
  Future<void> confirmEmail(String email, String code) async {
    try {
      await Amplify.Auth.confirmSignUp(
        username: email,
        confirmationCode: code,
      );
    } on AuthException catch (e) {
      throw Exception('Error confirming email: ${e.message}');
    }
  }

  @override
  Future<void> resendEmailVerificationCode(String email) async {
    try {
      await Amplify.Auth.resendSignUpCode(username: email);
    } on AuthException catch (e) {
      throw Exception('Error resending email verification code: ${e.message}');
    }
  }

  @override
  Future<AuthUser> confirmLoginWith2FA(String email, String code) async {
    try {
      await Amplify.Auth.confirmSignIn(
        confirmationValue: code,
      );
    } on AuthException catch (e) {
      throw Exception('Error confirming login with 2FA: ${e.message}');
    }

    final currentUser = await getCurrentUser();

    if (currentUser == null) {
      throw Exception('Failed to retrieve user after 2FA confirmation.');
    }

    return currentUser;
  }

  @override
  Future<String> configureTOTP() async {
    try {
      final totpSetup = await Amplify.Auth.setUpTotp();
      final setupUri = totpSetup.getSetupUri(appName: AppConstants.appName);

      return setupUri.toString();
    } on AuthException catch (e) {
      throw Exception('Error configuring TOTP: ${e.message}');
    }
  }

  @override
  Future<void> verifyAndEnableTOTP(String code) async {
    try {
      await Amplify.Auth.verifyTotpSetup(code);
    } on AuthException catch (e) {
      throw Exception('Error verifying and enabling TOTP: ${e.message}');
    }
  }

  @override
  Future<void> resetPassword(String email) async {
    try {
      await Amplify.Auth.resetPassword(username: email);
    } on AuthException catch (e) {
      throw Exception('Error resetting password: ${e.message}');
    }
  }

  @override
  Future<void> confirmPasswordReset(String email, String code, String newPassword) async {
    try {
      await Amplify.Auth.confirmResetPassword(
        username: email,
        newPassword: newPassword,
        confirmationCode: code,
      );
    } on AuthException catch (e) {
      throw Exception('Error confirming password reset: ${e.message}');
    }
  }
}