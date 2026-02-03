/// Authenticated User Entity
/// Represents an authenticated user in the system.
/// Parameters:
/// - [id]: Unique identifier for the user.
/// - [name]: Name of the user.
/// - [email]: Email address of the user.
/// 
class AuthUser {
  final String id;
  final String name;
  final String email;
  
  const AuthUser({
    required this.id,
    required this.name,
    required this.email,
  });

  AuthUser copyWith({
    String? id,
    String? name,
    String? email,
  }) {
    return AuthUser(
      id: id ?? this.id,
      name: name ?? this.name,
      email: email ?? this.email,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is AuthUser &&
          runtimeType == other.runtimeType &&
          id == other.id &&
          name == other.name &&
          email == other.email;

  @override
  int get hashCode => Object.hash(id, name, email);
  
  @override
  String toString() => 'AuthUser(id: $id, name: $name, email: $email)';
}