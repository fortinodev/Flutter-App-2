/// Authenticated User Entity
/// Represents an authenticated user in the system.
/// Parameters:
/// - [id]: Unique identifier for the user.
/// - [name]: Name of the user.
/// - [email]: Email address of the user.
/// - [isEmailVerified]: Whether the email has been verified.
/// - [phoneNumber]: Phone number of the user (optional).
/// - [mfaEnabled]: Whether multi-factor authentication is enabled.
/// - [createdAt]: Timestamp when the user account was created (optional).
/// 
class AuthUser {
  final String id;
  final String name;
  final String email;
  final bool isEmailVerified;
  final String? phoneNumber;
  final bool mfaEnabled;
  final DateTime? createdAt;
  
  const AuthUser({
    required this.id,
    required this.name,
    required this.email,
    this.isEmailVerified = false,
    this.phoneNumber,
    this.mfaEnabled = false,
    this.createdAt,
  });

  AuthUser copyWith({
    String? id,
    String? name,
    String? email,
    bool? isEmailVerified,
    String? phoneNumber,
    bool? mfaEnabled,
    DateTime? createdAt,
  }) {
    return AuthUser(
      id: id ?? this.id,
      name: name ?? this.name,
      email: email ?? this.email,
      isEmailVerified: isEmailVerified ?? this.isEmailVerified,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      mfaEnabled: mfaEnabled ?? this.mfaEnabled,
      createdAt: createdAt ?? this.createdAt,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AuthUser &&
          runtimeType == other.runtimeType &&
          id == other.id &&
          name == other.name &&
          email == other.email &&
          isEmailVerified == other.isEmailVerified &&
          phoneNumber == other.phoneNumber &&
          mfaEnabled == other.mfaEnabled &&
          createdAt == other.createdAt;

  @override
  int get hashCode => Object.hash(
    id, 
    name, 
    email, 
    isEmailVerified, 
    phoneNumber, 
    mfaEnabled, 
    createdAt,
  );
  
  @override
  String toString() => 'AuthUser(id: $id, name: $name, email: $email, '
      'isEmailVerified: $isEmailVerified, phoneNumber: $phoneNumber, '
      'mfaEnabled: $mfaEnabled, createdAt: $createdAt)';
}