import 'package:amplify_flutter/amplify_flutter.dart';
import 'package:amplify_auth_cognito/amplify_auth_cognito.dart';
import 'package:flutter/foundation.dart';

/// Manages authentication session state and automatic token refresh
/// Listens to Amplify Auth events and handles session expiration
class AuthSessionManager {
  static final AuthSessionManager _instance = AuthSessionManager._internal();
  factory AuthSessionManager() => _instance;
  AuthSessionManager._internal();

  bool _isListening = false;
  final ValueNotifier<AuthSessionStatus> _sessionStatus = 
      ValueNotifier(AuthSessionStatus.unknown);

  /// Current session status
  ValueNotifier<AuthSessionStatus> get sessionStatus => _sessionStatus;

  /// Initialize session manager and start listening to auth events
  Future<void> initialize() async {
    if (_isListening) return;

    // Check initial session
    await _checkSession();

    // Listen to auth events
    _listenToAuthEvents();
    _isListening = true;
  }

  /// Check current session status
  Future<void> _checkSession() async {
    try {
      final session = await Amplify.Auth.fetchAuthSession();
      
      if (session.isSignedIn) {
        _sessionStatus.value = AuthSessionStatus.authenticated;
      } else {
        _sessionStatus.value = AuthSessionStatus.unauthenticated;
      }
    } catch (e) {
      _sessionStatus.value = AuthSessionStatus.error;
      _log('Error checking session: $e');
    }
  }

  /// Listen to Amplify auth events
  void _listenToAuthEvents() {
    Amplify.Hub.listen(HubChannel.Auth, (event) {
      _log('Auth Event: ${event.eventName}');

      switch (event.eventName) {
        case 'SIGNED_IN':
          _sessionStatus.value = AuthSessionStatus.authenticated;
          break;

        case 'SIGNED_OUT':
        case 'SESSION_EXPIRED':
          _sessionStatus.value = AuthSessionStatus.unauthenticated;
          break;

        case 'TOKEN_REFRESH':
          _log('Token refreshed successfully');
          break;

        case 'TOKEN_REFRESH_FAILED':
          _log('Token refresh failed');
          _sessionStatus.value = AuthSessionStatus.expired;
          break;

        case 'USER_DELETED':
          _sessionStatus.value = AuthSessionStatus.unauthenticated;
          break;

        default:
          _log('Unhandled auth event: ${event.eventName}');
      }
    });
  }

  /// Manually refresh the session
  Future<bool> refreshSession() async {
    try {
      final session = await Amplify.Auth.fetchAuthSession(
        options: const FetchAuthSessionOptions(forceRefresh: true),
      );
      
      if (session.isSignedIn) {
        _sessionStatus.value = AuthSessionStatus.authenticated;
        return true;
      } else {
        _sessionStatus.value = AuthSessionStatus.unauthenticated;
        return false;
      }
    } catch (e) {
      _log('Error refreshing session: $e');
      _sessionStatus.value = AuthSessionStatus.error;
      return false;
    }
  }

  /// Get current auth tokens (for debugging or manual API calls)
  Future<AuthTokens?> getTokens() async {
    try {
      final session = await Amplify.Auth.fetchAuthSession();
      
      if (session is CognitoAuthSession) {
        final tokens = session.userPoolTokensResult.value;
        return AuthTokens(
          accessToken: tokens.accessToken.raw,
          idToken: tokens.idToken.raw,
          refreshToken: tokens.refreshToken,
        );
      }
      return null;
    } catch (e) {
      _log('Error fetching tokens: $e');
      return null;
    }
  }

  /// Dispose resources
  void dispose() {
    _isListening = false;
    // Note: Amplify Hub doesn't provide a way to unsubscribe from specific listeners
  }

  void _log(String message) {
    if (kDebugMode) {
      safePrint('[AuthSessionManager] $message');
    }
  }
}

/// Status of the authentication session
enum AuthSessionStatus {
  unknown,
  authenticated,
  unauthenticated,
  expired,
  error,
}

/// Container for auth tokens
class AuthTokens {
  final String? accessToken;
  final String? idToken;
  final String? refreshToken;

  AuthTokens({
    this.accessToken,
    this.idToken,
    this.refreshToken,
  });

  bool get hasTokens => 
      accessToken != null && idToken != null;
}
