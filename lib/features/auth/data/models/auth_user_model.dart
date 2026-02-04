  import '../../domain/entities/auth_user.dart';

  /// Data model for Authenticated User
  /// Extends [AuthUser] to include data model specific functionalities.
  /// 
  class AuthUserModel {
    final String id;
    final String name;
    final String email;
    final bool isEmailVerified;
    final String? phoneNumber;
    final bool mfaEnabled;
    final DateTime? createdAt;

    const AuthUserModel({
      required this.id,
      required this.name,
      required this.email,
      this.isEmailVerified = false,
      this.phoneNumber,
      this.mfaEnabled = false,
      this.createdAt,
    });


    /// Creates an instance of [AuthUserModel] from a JSON map.
    factory AuthUserModel.fromJson(Map<String, dynamic> json) {
      return AuthUserModel(
        id: json['id'] as String,
        name: json['name'] as String,
        email: json['email'] as String,
        isEmailVerified: json['isEmailVerified'] as bool? ?? false,
        phoneNumber: json['phoneNumber'] as String?,
        mfaEnabled: json['mfaEnabled'] as bool? ?? false,
        createdAt: json['createdAt'] != null 
            ? DateTime.parse(json['createdAt'] as String)
            : null,
      );
    }

    /// Converts the [AuthUserModel] instance to a JSON map.
    Map<String, dynamic> toJson() {
      return {
        'id': id,
        'name': name,
        'email': email,
        'isEmailVerified': isEmailVerified,
        'phoneNumber': phoneNumber,
        'mfaEnabled': mfaEnabled,
        'createdAt': createdAt?.toIso8601String(),
      };
    }

    /// Converts [AuthUserModel] to [AuthUser] entity.
    AuthUser toEntity() {
      return AuthUser(
        id: id,
        name: name,
        email: email,
        isEmailVerified: isEmailVerified,
        phoneNumber: phoneNumber,
        mfaEnabled: mfaEnabled,
        createdAt: createdAt,
      );
    }

    /// Creates an instance of [AuthUserModel] from an [AuthUser] entity.
    factory AuthUserModel.fromEntity(AuthUser user) {
      return AuthUserModel(
        id: user.id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        phoneNumber: user.phoneNumber,
        mfaEnabled: user.mfaEnabled,
        createdAt: user.createdAt,
      );
    }
    
  }