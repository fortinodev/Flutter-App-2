  import '../../domain/entities/auth_user.dart';

  /// Data model for Authenticated User
  /// Extends [AuthUser] to include data model specific functionalities.
  /// 
  class AuthUserModel {
    final String id;
    final String name;
    final String email;

    const AuthUserModel({
      required this.id,
      required this.name,
      required this.email,
    });


    /// Creates an instance of [AuthUserModel] from a JSON map.
    factory AuthUserModel.fromJson(Map<String, dynamic> json) {
      return AuthUserModel(
        id: json['id'] as String,
        name: json['name'] as String,
        email: json['email'] as String,
      );
    }

    /// Converts the [AuthUserModel] instance to a JSON map.
    Map<String, dynamic> toJson() {
      return {
        'id': id,
        'name': name,
        'email': email,
      };
    }

    /// Converts [AuthUserModel] to [AuthUser] entity.
    AuthUser toEntity() {
      return AuthUser(
        id: id,
        name: name,
        email: email,
      );
    }

    /// Creates an instance of [AuthUserModel] from an [AuthUser] entity.
    factory AuthUserModel.fromEntity(AuthUser user) {
      return AuthUserModel(
        id: user.id,
        name: user.name,
        email: user.email,
      );
    }
    
  }