# 🏗️ Guía de Desarrollo - Nuevas Features

**Documento**: Template para implementar nuevas features siguiendo la arquitectura establecida  
**Última actualización**: 4 de Febrero 2026

---

## 📋 Tabla de Contenidos

1. [Patrón de Arquitectura](#patrón-de-arquitectura)
2. [Template de Feature](#template-de-feature)
3. [Checklist de Implementación](#checklist-de-implementación)
4. [Ejemplos Prácticos](#ejemplos-prácticos)
5. [Common Patterns](#common-patterns)
6. [Testing Strategy](#testing-strategy)

---

## 🎯 Patrón de Arquitectura

### Clean Architecture (Establecida)

```
features/
└── [feature_name]/
    ├── domain/              # Reglas de negocio (independiente)
    │   ├── entities/        # Objetos de negocio
    │   ├── repositories/    # Contratos/Interfaces
    │   └── usecases/        # Casos de uso
    ├── data/                # Implementación de datos
    │   ├── models/          # Serialización
    │   ├── datasources/     # API, Local DB, etc.
    │   └── repositories/    # Implementación de contratos
    └── presentation/        # UI y Estado
        ├── providers/       # State management
        ├── screens/         # Pantallas
        └── widgets/         # Componentes reutilizables
```

---

## 📝 Template de Feature

### 1. Crear Estructura de Carpetas

```bash
# Ejemplo: Feature de Profile
mkdir -p lib/features/profile/{domain/{entities,repositories,usecases},data/{models,datasources,repositories},presentation/{providers,screens,widgets}}
```

### 2. Domain Layer (Primero)

#### 2.1. Entity (Objeto de negocio)

```dart
// lib/features/profile/domain/entities/user_profile.dart

/// Entidad de perfil de usuario
class UserProfile {
  final String id;
  final String name;
  final String bio;
  final String? avatarUrl;
  final DateTime? birthDate;
  
  const UserProfile({
    required this.id,
    required this.name,
    required this.bio,
    this.avatarUrl,
    this.birthDate,
  });

  UserProfile copyWith({
    String? id,
    String? name,
    String? bio,
    String? avatarUrl,
    DateTime? birthDate,
  }) {
    return UserProfile(
      id: id ?? this.id,
      name: name ?? this.name,
      bio: bio ?? this.bio,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      birthDate: birthDate ?? this.birthDate,
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is UserProfile &&
          runtimeType == other.runtimeType &&
          id == other.id &&
          name == other.name;

  @override
  int get hashCode => Object.hash(id, name, bio);

  @override
  String toString() => 'UserProfile(id: $id, name: $name)';
}
```

#### 2.2. Repository Interface (Contrato)

```dart
// lib/features/profile/domain/repositories/profile_repository.dart

import '../entities/user_profile.dart';

/// Contrato del repositorio de perfil
/// Define qué operaciones se pueden hacer, no cómo
abstract class ProfileRepository {
  Future<UserProfile> getProfile(String userId);
  Future<UserProfile> updateProfile(UserProfile profile);
  Future<void> uploadAvatar(String userId, String imagePath);
  Future<void> deleteProfile(String userId);
}
```

#### 2.3. Use Cases (Lógica de negocio)

```dart
// lib/features/profile/domain/usecases/get_profile_usecase.dart

import '../entities/user_profile.dart';
import '../repositories/profile_repository.dart';

/// Parámetros para GetProfileUseCase
class GetProfileParams {
  final String userId;
  GetProfileParams({required this.userId});
}

/// Caso de uso: Obtener perfil de usuario
class GetProfileUseCase {
  final ProfileRepository repository;

  GetProfileUseCase(this.repository);

  Future<UserProfile> call(GetProfileParams params) async {
    return await repository.getProfile(params.userId);
  }
}
```

```dart
// lib/features/profile/domain/usecases/update_profile_usecase.dart

import '../entities/user_profile.dart';
import '../repositories/profile_repository.dart';

class UpdateProfileParams {
  final UserProfile profile;
  UpdateProfileParams({required this.profile});
}

class UpdateProfileUseCase {
  final ProfileRepository repository;

  UpdateProfileUseCase(this.repository);

  Future<UserProfile> call(UpdateProfileParams params) async {
    // Aquí puedes agregar validaciones de negocio
    if (params.profile.name.isEmpty) {
      throw Exception('Name cannot be empty');
    }
    
    return await repository.updateProfile(params.profile);
  }
}
```

### 3. Data Layer (Implementación)

#### 3.1. Model (Serialización)

```dart
// lib/features/profile/data/models/user_profile_model.dart

import '../../domain/entities/user_profile.dart';

/// Modelo de datos para UserProfile
/// Maneja serialización JSON
class UserProfileModel {
  final String id;
  final String name;
  final String bio;
  final String? avatarUrl;
  final DateTime? birthDate;

  const UserProfileModel({
    required this.id,
    required this.name,
    required this.bio,
    this.avatarUrl,
    this.birthDate,
  });

  /// Desde JSON (API response)
  factory UserProfileModel.fromJson(Map<String, dynamic> json) {
    return UserProfileModel(
      id: json['id'] as String,
      name: json['name'] as String,
      bio: json['bio'] as String? ?? '',
      avatarUrl: json['avatarUrl'] as String?,
      birthDate: json['birthDate'] != null
          ? DateTime.parse(json['birthDate'] as String)
          : null,
    );
  }

  /// A JSON (para enviar a API)
  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'bio': bio,
      'avatarUrl': avatarUrl,
      'birthDate': birthDate?.toIso8601String(),
    };
  }

  /// A Entity (Domain)
  UserProfile toEntity() {
    return UserProfile(
      id: id,
      name: name,
      bio: bio,
      avatarUrl: avatarUrl,
      birthDate: birthDate,
    );
  }

  /// Desde Entity
  factory UserProfileModel.fromEntity(UserProfile entity) {
    return UserProfileModel(
      id: entity.id,
      name: entity.name,
      bio: entity.bio,
      avatarUrl: entity.avatarUrl,
      birthDate: entity.birthDate,
    );
  }
}
```

#### 3.2. DataSource (Acceso a datos)

```dart
// lib/features/profile/data/datasources/profile_remote_datasource.dart

import 'package:amplify_flutter/amplify_flutter.dart';
import '../models/user_profile_model.dart';

/// DataSource remoto para perfiles
/// Maneja comunicación con Amplify Storage/API
abstract class ProfileRemoteDataSource {
  Future<UserProfileModel> getProfile(String userId);
  Future<UserProfileModel> updateProfile(UserProfileModel profile);
  Future<String> uploadAvatar(String userId, String imagePath);
}

/// Implementación con Amplify
class AmplifyProfileDataSource implements ProfileRemoteDataSource {
  @override
  Future<UserProfileModel> getProfile(String userId) async {
    try {
      // Ejemplo con Amplify API
      final request = GraphQLRequest<String>(
        document: '''
          query GetProfile(\$id: ID!) {
            getProfile(id: \$id) {
              id name bio avatarUrl birthDate
            }
          }
        ''',
        variables: {'id': userId},
      );

      final response = await Amplify.API.query(request: request).response;
      
      if (response.errors.isNotEmpty) {
        throw Exception(response.errors.first.message);
      }

      final json = jsonDecode(response.data ?? '{}');
      return UserProfileModel.fromJson(json['getProfile']);
      
    } on ApiException catch (e) {
      throw Exception('Failed to get profile: ${e.message}');
    }
  }

  @override
  Future<UserProfileModel> updateProfile(UserProfileModel profile) async {
    try {
      final request = GraphQLRequest<String>(
        document: '''
          mutation UpdateProfile(\$input: UpdateProfileInput!) {
            updateProfile(input: \$input) {
              id name bio avatarUrl birthDate
            }
          }
        ''',
        variables: {'input': profile.toJson()},
      );

      final response = await Amplify.API.mutate(request: request).response;
      
      if (response.errors.isNotEmpty) {
        throw Exception(response.errors.first.message);
      }

      final json = jsonDecode(response.data ?? '{}');
      return UserProfileModel.fromJson(json['updateProfile']);
      
    } on ApiException catch (e) {
      throw Exception('Failed to update profile: ${e.message}');
    }
  }

  @override
  Future<String> uploadAvatar(String userId, String imagePath) async {
    try {
      final file = AWSFile.fromPath(imagePath);
      final key = 'avatars/$userId.jpg';

      final result = await Amplify.Storage.uploadFile(
        localFile: file,
        key: key,
      ).result;

      return result.uploadedItem.key;
      
    } on StorageException catch (e) {
      throw Exception('Failed to upload avatar: ${e.message}');
    }
  }
}
```

#### 3.3. Repository Implementation

```dart
// lib/features/profile/data/repositories/profile_repository_impl.dart

import '../../domain/entities/user_profile.dart';
import '../../domain/repositories/profile_repository.dart';
import '../datasources/profile_remote_datasource.dart';
import '../models/user_profile_model.dart';

/// Implementación del repositorio de perfil
class ProfileRepositoryImpl implements ProfileRepository {
  final ProfileRemoteDataSource remoteDataSource;

  ProfileRepositoryImpl(this.remoteDataSource);

  @override
  Future<UserProfile> getProfile(String userId) async {
    try {
      final model = await remoteDataSource.getProfile(userId);
      return model.toEntity();
    } catch (e) {
      throw Exception('Repository: Failed to get profile - $e');
    }
  }

  @override
  Future<UserProfile> updateProfile(UserProfile profile) async {
    try {
      final model = UserProfileModel.fromEntity(profile);
      final updated = await remoteDataSource.updateProfile(model);
      return updated.toEntity();
    } catch (e) {
      throw Exception('Repository: Failed to update profile - $e');
    }
  }

  @override
  Future<void> uploadAvatar(String userId, String imagePath) async {
    try {
      await remoteDataSource.uploadAvatar(userId, imagePath);
    } catch (e) {
      throw Exception('Repository: Failed to upload avatar - $e');
    }
  }

  @override
  Future<void> deleteProfile(String userId) async {
    // Implementación
    throw UnimplementedError('Delete profile not implemented yet');
  }
}
```

### 4. Presentation Layer (UI y Estado)

#### 4.1. Provider (State Management)

```dart
// lib/features/profile/presentation/providers/profile_provider.dart

import 'package:flutter/material.dart';
import '../../domain/entities/user_profile.dart';
import '../../domain/usecases/get_profile_usecase.dart';
import '../../domain/usecases/update_profile_usecase.dart';

/// Provider para gestión de estado de perfil
class ProfileProvider with ChangeNotifier {
  final GetProfileUseCase _getProfileUseCase;
  final UpdateProfileUseCase _updateProfileUseCase;

  UserProfile? _profile;
  bool _isLoading = false;
  String? _error;

  ProfileProvider(
    this._getProfileUseCase,
    this._updateProfileUseCase,
  );

  // Getters
  UserProfile? get profile => _profile;
  bool get isLoading => _isLoading;
  String? get error => _error;

  /// Cargar perfil
  Future<void> loadProfile(String userId) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _profile = await _getProfileUseCase.call(
        GetProfileParams(userId: userId),
      );
    } catch (e) {
      _error = e.toString();
      _profile = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Actualizar perfil
  Future<bool> updateProfile(UserProfile profile) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _profile = await _updateProfileUseCase.call(
        UpdateProfileParams(profile: profile),
      );
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Limpiar error
  void clearError() {
    _error = null;
    notifyListeners();
  }
}
```

#### 4.2. Screen (UI)

```dart
// lib/features/profile/presentation/screens/profile_screen.dart

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/profile_provider.dart';
import '../widgets/profile_avatar.dart';
import '../widgets/profile_info_card.dart';

class ProfileScreen extends StatefulWidget {
  final String userId;
  
  const ProfileScreen({super.key, required this.userId});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  @override
  void initState() {
    super.initState();
    // Cargar perfil al iniciar
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<ProfileProvider>().loadProfile(widget.userId);
    });
  }

  @override
  Widget build(BuildContext context) {
    final profileProvider = context.watch<ProfileProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () {
              // Navegar a edit profile
              Navigator.pushNamed(context, '/edit-profile');
            },
          ),
        ],
      ),
      body: _buildBody(profileProvider),
    );
  }

  Widget _buildBody(ProfileProvider provider) {
    if (provider.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (provider.error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('Error: ${provider.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => provider.loadProfile(widget.userId),
              child: const Text('Retry'),
            ),
          ],
        ),
      );
    }

    if (provider.profile == null) {
      return const Center(child: Text('No profile found'));
    }

    final profile = provider.profile!;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          ProfileAvatar(avatarUrl: profile.avatarUrl),
          const SizedBox(height: 24),
          Text(
            profile.name,
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 8),
          Text(
            profile.bio,
            style: Theme.of(context).textTheme.bodyLarge,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          ProfileInfoCard(profile: profile),
        ],
      ),
    );
  }
}
```

#### 4.3. Widget Reutilizable

```dart
// lib/features/profile/presentation/widgets/profile_avatar.dart

import 'package:flutter/material.dart';

class ProfileAvatar extends StatelessWidget {
  final String? avatarUrl;
  final double size;

  const ProfileAvatar({
    super.key,
    this.avatarUrl,
    this.size = 120,
  });

  @override
  Widget build(BuildContext context) {
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: Theme.of(context).primaryColor.withOpacity(0.1),
      backgroundImage: avatarUrl != null 
          ? NetworkImage(avatarUrl!) 
          : null,
      child: avatarUrl == null
          ? Icon(
              Icons.person,
              size: size * 0.6,
              color: Theme.of(context).primaryColor,
            )
          : null,
    );
  }
}
```

### 5. Dependency Injection (main.dart)

```dart
// lib/main.dart (agregar al MultiProvider)

Widget build(BuildContext context) {
  // Repositories
  final authRepository = AmplifyAuthRepository();
  final profileRepository = ProfileRepositoryImpl(
    AmplifyProfileDataSource(),
  );
  
  // Use Cases - Auth
  final getCurrentUserUseCase = GetCurrentUserUseCase(authRepository);
  // ... otros use cases de auth
  
  // Use Cases - Profile
  final getProfileUseCase = GetProfileUseCase(profileRepository);
  final updateProfileUseCase = UpdateProfileUseCase(profileRepository);
  
  return MultiProvider(
    providers: [
      // Theme Provider
      ChangeNotifierProvider(
        create: (_) => ThemeProvider(),
      ),
      
      // Auth Providers
      ChangeNotifierProvider(
        create: (_) => SessionProvider(getCurrentUserUseCase),
      ),
      ChangeNotifierProvider(
        create: (_) => LoginProvider(loginUseCase, logoutUseCase, authRepository),
      ),
      ChangeNotifierProvider(
        create: (_) => SignupProvider(
          signupUseCase,
          confirmSignupUseCase,
          resendConfirmationCodeUseCase,
        ),
      ),
      
      // Profile Provider ⭐ NUEVO
      ChangeNotifierProvider(
        create: (_) => ProfileProvider(
          getProfileUseCase,
          updateProfileUseCase,
        ),
      ),
    ],
    child: // ... MaterialApp
  );
}
```

---

## ✅ Checklist de Implementación

### Domain Layer
- [ ] Crear entity con copyWith, ==, hashCode, toString
- [ ] Crear repository interface (abstract class)
- [ ] Crear use cases con params classes
- [ ] Validar que domain no tenga imports de data/presentation

### Data Layer
- [ ] Crear model con fromJson, toJson, toEntity, fromEntity
- [ ] Crear datasource (remote/local) abstract + implementation
- [ ] Crear repository implementation
- [ ] Agregar error handling en todos los métodos
- [ ] Testear serialización JSON

### Presentation Layer
- [ ] Crear provider con ChangeNotifier
- [ ] Implementar getters y setters necesarios
- [ ] Agregar loading states
- [ ] Agregar error handling
- [ ] Crear screens con StatefulWidget si necesita lifecycle
- [ ] Crear widgets reutilizables si aplica
- [ ] Conectar provider en main.dart con DI

### Testing
- [ ] Unit tests para use cases
- [ ] Unit tests para providers
- [ ] Widget tests para screens principales
- [ ] Integration test para flujo completo (opcional)

### Documentation
- [ ] Comentar clases públicas
- [ ] Documentar decisiones de diseño importantes
- [ ] Agregar ejemplos de uso en README si es feature compleja

---

## 🎨 Common Patterns

### 1. Loading State Pattern

```dart
class MyProvider with ChangeNotifier {
  bool _isLoading = false;
  bool get isLoading => _isLoading;

  Future<void> doSomething() async {
    _isLoading = true;
    notifyListeners();
    
    try {
      // hacer algo
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}
```

### 2. Error Handling Pattern

```dart
class MyProvider with ChangeNotifier {
  String? _error;
  String? get error => _error;

  Future<void> doSomething() async {
    _error = null;
    notifyListeners();
    
    try {
      // hacer algo
    } catch (e) {
      _error = e.toString();
      notifyListeners();
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}
```

### 3. Pagination Pattern

```dart
class ListProvider with ChangeNotifier {
  List<Item> _items = [];
  bool _hasMore = true;
  bool _isLoadingMore = false;
  
  List<Item> get items => _items;
  bool get hasMore => _hasMore;
  bool get isLoadingMore => _isLoadingMore;

  Future<void> loadMore() async {
    if (_isLoadingMore || !_hasMore) return;
    
    _isLoadingMore = true;
    notifyListeners();
    
    try {
      final newItems = await _useCase.call(
        LoadItemsParams(offset: _items.length),
      );
      
      if (newItems.isEmpty) {
        _hasMore = false;
      } else {
        _items.addAll(newItems);
      }
    } finally {
      _isLoadingMore = false;
      notifyListeners();
    }
  }
}
```

### 4. Search/Filter Pattern

```dart
class SearchProvider with ChangeNotifier {
  String _query = '';
  List<Item> _allItems = [];
  List<Item> _filteredItems = [];
  
  String get query => _query;
  List<Item> get items => _filteredItems;

  void setQuery(String query) {
    _query = query;
    _applyFilter();
    notifyListeners();
  }

  void _applyFilter() {
    if (_query.isEmpty) {
      _filteredItems = _allItems;
    } else {
      _filteredItems = _allItems
          .where((item) => item.name.toLowerCase().contains(_query.toLowerCase()))
          .toList();
    }
  }
}
```

---

## 🧪 Testing Strategy

### Unit Tests (Use Cases)

```dart
// test/features/profile/domain/usecases/get_profile_usecase_test.dart

import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class MockProfileRepository extends Mock implements ProfileRepository {}

void main() {
  late GetProfileUseCase useCase;
  late MockProfileRepository mockRepository;

  setUp(() {
    mockRepository = MockProfileRepository();
    useCase = GetProfileUseCase(mockRepository);
  });

  test('should return UserProfile from repository', () async {
    // Arrange
    final testProfile = UserProfile(
      id: '123',
      name: 'Test User',
      bio: 'Test bio',
    );
    when(() => mockRepository.getProfile('123'))
        .thenAnswer((_) async => testProfile);

    // Act
    final result = await useCase.call(GetProfileParams(userId: '123'));

    // Assert
    expect(result, testProfile);
    verify(() => mockRepository.getProfile('123')).called(1);
  });
}
```

### Widget Tests (Screens)

```dart
// test/features/profile/presentation/screens/profile_screen_test.dart

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:mocktail/mocktail.dart';

class MockProfileProvider extends Mock implements ProfileProvider {}

void main() {
  late MockProfileProvider mockProvider;

  setUp(() {
    mockProvider = MockProfileProvider();
  });

  Widget createTestWidget() {
    return ChangeNotifierProvider<ProfileProvider>.value(
      value: mockProvider,
      child: const MaterialApp(
        home: ProfileScreen(userId: '123'),
      ),
    );
  }

  testWidgets('shows loading indicator when loading', (tester) async {
    // Arrange
    when(() => mockProvider.isLoading).thenReturn(true);
    when(() => mockProvider.error).thenReturn(null);
    when(() => mockProvider.profile).thenReturn(null);

    // Act
    await tester.pumpWidget(createTestWidget());

    // Assert
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });
}
```

---

## 📚 Recursos

### Documentación Oficial
- [Flutter Clean Architecture](https://resocoder.com/flutter-clean-architecture-tdd/)
- [Provider Pattern](https://docs.flutter.dev/development/data-and-backend/state-mgmt/simple)
- [Amplify Flutter](https://docs.amplify.aws/flutter/)

### Librerías Recomendadas
```yaml
dependencies:
  # State Management
  provider: ^6.1.0
  
  # Code Generation
  freezed_annotation: ^2.4.0
  json_annotation: ^4.8.0

dev_dependencies:
  # Code Generation
  build_runner: ^2.4.0
  freezed: ^2.4.0
  json_serializable: ^6.7.0
  
  # Testing
  mocktail: ^1.0.0
  integration_test:
    sdk: flutter
```

---

**Próximos pasos**: 
1. Copiar este template para cada nueva feature
2. Seguir el orden: Domain → Data → Presentation
3. Testear cada capa antes de continuar
4. Documentar decisiones importantes

**Mantener consistencia con la arquitectura de Auth establecida!** ✅
