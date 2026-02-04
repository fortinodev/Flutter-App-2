import 'package:amplify_flutter/amplify_flutter.dart' hide AuthUser;
import '../../domain/repositories/auth_repository.dart';
import '../../domain/entities/auth_user.dart';
import '../models/auth_user_model.dart';
import '../../../../core/constants/app_constants.dart';
import '../../../../core/utils/auth_error_handler.dart';
import '../../../../core/exceptions/auth_exceptions.dart';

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
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
    
  }

  @override
  Future<void> signOut() async {
    try {
      await Amplify.Auth.signOut();
    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }

  @override
  Future<AuthUser?> getCurrentUser() async {
    try {
      
      final cognitoUser = await Amplify.Auth.getCurrentUser();
      final attributes = await Amplify.Auth.fetchUserAttributes();

      // ✅ FIX: Safely extract attributes with fallback values to prevent crashes
      final nameAttr = attributes.firstWhere(
        (attr) => attr.userAttributeKey.toString() == 'name',
        orElse: () => AuthUserAttribute(
          userAttributeKey: AuthUserAttributeKey.name,
          value: 'User', // Default fallback
        ),
      );

      final emailAttr = attributes.firstWhere(
        (attr) => attr.userAttributeKey.toString() == 'email',
        orElse: () => AuthUserAttribute(
          userAttributeKey: AuthUserAttributeKey.email,
          value: '', // Empty fallback - email should always exist but defensive coding
        ),
      );

      // Extract email_verified attribute
      final emailVerifiedAttr = attributes.firstWhere(
        (attr) => attr.userAttributeKey.key == 'email_verified',
        orElse: () => const AuthUserAttribute(
          userAttributeKey: CognitoUserAttributeKey.emailVerified,
          value: 'false',
        ),
      );

      // Extract phone number (optional)
      final phoneAttr = attributes.firstWhere(
        (attr) => attr.userAttributeKey.toString() == 'phone_number',
        orElse: () => AuthUserAttribute(
          userAttributeKey: AuthUserAttributeKey.phoneNumber,
          value: '',
        ),
      );

      // Check if MFA is enabled (Amplify doesn't expose this directly, default to false)
      // In production, you'd need to check user preferences or session tokens
      final mfaEnabled = false; // Placeholder - Cognito doesn't expose this easily

      final model = AuthUserModel(
        id: cognitoUser.userId,
        name: nameAttr.value,
        email: emailAttr.value,
        isEmailVerified: emailVerifiedAttr.value.toLowerCase() == 'true',
        phoneNumber: phoneAttr.value.isEmpty ? null : phoneAttr.value,
        mfaEnabled: mfaEnabled,
        createdAt: null, // Cognito doesn't expose creation date in user attributes
      );

      return model.toEntity();

    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }


  @override
  Future<AuthUser> signUp(String name, String email, String password) async {
    try {
      final result = await Amplify.Auth.signUp(
        username: email, // ✅ FIX: Use email as username for consistency
        password: password, 
        options: SignUpOptions(
          userAttributes: {
            AuthUserAttributeKey.email: email,
            AuthUserAttributeKey.name: name, // ✅ FIX: Store name as attribute
          },
        ));

      // ✅ FIX: When confirmation is required, don't throw error
      // Instead, throw a specific exception that the UI can handle
      if (result.nextStep.signUpStep == AuthSignUpStep.confirmSignUp) {
        throw AuthConfirmationRequiredException(
          'Please check your email for a verification code.',
          email,
        );
      }
      
      // If no confirmation needed (shouldn't happen with Cognito), auto sign in
      final signInResult = await signIn(email, password);

      return signInResult;

    } on AuthConfirmationRequiredException {
      rethrow; // Let the provider handle this specific case
    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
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
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }

  @override
  Future<void> resendEmailVerificationCode(String email) async {
    try {
      await Amplify.Auth.resendSignUpCode(username: email);
    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }

  @override
  Future<AuthUser> confirmLoginWith2FA(String email, String code) async {
    try {
      await Amplify.Auth.confirmSignIn(
        confirmationValue: code,
      );
    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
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
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }

  @override
  Future<void> verifyAndEnableTOTP(String code) async {
    try {
      await Amplify.Auth.verifyTotpSetup(code);
    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }

  @override
  Future<void> resetPassword(String email) async {
    try {
      await Amplify.Auth.resetPassword(username: email);
    } on AuthException catch (e) {
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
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
      throw Exception(AuthErrorHandler.handleAuthException(e));
    } catch (e) {
      throw Exception(AuthErrorHandler.handleGenericException(e as Exception));
    }
  }
}