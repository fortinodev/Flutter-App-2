import 'package:flutter/material.dart';
import '../../domain/entities/auth_user.dart';
import '../../domain/usecases/get_current_user_usecase.dart';
import '../../../../core/utils/auth_session_manager.dart';

/// Provider for managing authentication session and current user state
class SessionProvider with ChangeNotifier {
  final GetCurrentUserUseCase _getCurrentUserUseCase;
  final AuthSessionManager _sessionManager = AuthSessionManager();

  AuthUser? _currentUser;
  bool _isLoading = false;
  String? _error;

  SessionProvider(this._getCurrentUserUseCase) {
    _initializeSessionManager();
    loadCurrentUser();
  }

  /// Initialize session manager and listen to session changes
  Future<void> _initializeSessionManager() async {
    await _sessionManager.initialize();
    
    // Listen to session status changes
    _sessionManager.sessionStatus.addListener(_handleSessionChange);
  }

  /// Handle session status changes
  void _handleSessionChange() {
    final status = _sessionManager.sessionStatus.value;
    
    switch (status) {
      case AuthSessionStatus.expired:
      case AuthSessionStatus.unauthenticated:
        // Session expired or user signed out, clear current user
        _currentUser = null;
        _error = 'Your session has expired. Please sign in again.';
        notifyListeners();
        break;
      case AuthSessionStatus.authenticated:
        // Session is valid, ensure we have user data
        if (_currentUser == null) {
          loadCurrentUser();
        }
        break;
      default:
        break;
    }
  }

  @override
  void dispose() {
    _sessionManager.sessionStatus.removeListener(_handleSessionChange);
    super.dispose();
  }

  // Getters
  AuthUser? get currentUser => _currentUser;
  bool get isLoading => _isLoading;
  String? get error => _error;
  bool get isLoggedIn => _currentUser != null;
  String get username => _currentUser?.name ?? 'Guest';
  String get email => _currentUser?.email ?? '';
  String get userId => _currentUser?.id ?? '';

  /// Load current authenticated user
  Future<void> loadCurrentUser() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _currentUser = await _getCurrentUserUseCase.call();
    } catch (e) {
      _error = e.toString();
      _currentUser = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Clear current user session
  void clearSession() {
    _currentUser = null;
    _error = null;
    notifyListeners();
  }

  /// Update current user data
  void updateUser(AuthUser user) {
    _currentUser = user;
    notifyListeners();
  }

  /// Clear error message
  void clearError() {
    _error = null;
    notifyListeners();
  }
}
