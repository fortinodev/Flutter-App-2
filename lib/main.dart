import 'package:flutter/material.dart';
import 'package:amplify_flutter/amplify_flutter.dart';
import 'package:amplify_auth_cognito/amplify_auth_cognito.dart';
import 'package:flutter_application_2_for/features/auth/data/repositories/amplify_auth_repository.dart';
import 'package:provider/provider.dart';
import 'app/providers/theme_provider.dart';
import 'app/theme/app_theme.dart';
import 'features/auth/domain/usecases/get_current_user_usecase.dart';
import 'features/auth/domain/usecases/login_usecase.dart';
import 'features/auth/domain/usecases/logout_usecase.dart';
import 'features/auth/domain/usecases/signup_usecase.dart';
import 'features/auth/domain/usecases/confirm_signup_usecase.dart';
import 'features/auth/domain/usecases/resend_confirmation_code_usecase.dart';
import 'features/auth/presentation/providers/session_provider.dart';
import 'features/auth/presentation/providers/login_provider.dart';
import 'features/auth/presentation/providers/signup_provider.dart';
import 'features/auth/presentation/screens/login_screen.dart';
import 'features/home/presentation/screens/home_screen.dart';
import 'features/catalog/data/repositories/http_catalog_repository.dart';
import 'features/catalog/domain/usecases/list_books_usecase.dart';
import 'features/catalog/presentation/providers/catalog_provider.dart';
import 'features/catalog/presentation/screens/books_list_screen.dart';
import 'features/lending/data/repositories/http_lending_repository.dart';
import 'features/lending/domain/usecases/borrow_book_usecase.dart';
import 'features/lending/domain/usecases/get_active_loans_usecase.dart';
import 'features/lending/domain/usecases/return_book_usecase.dart';
import 'features/lending/presentation/providers/lending_provider.dart';
import 'amplify_outputs.dart'; 

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Configure Amplify
  await _configureAmplify();
  
  runApp(const MainApp());
}

/// Configure Amplify with Auth plugin
Future<void> _configureAmplify() async {
  try {
    // Add Auth plugin
    final auth = AmplifyAuthCognito();
    await Amplify.addPlugin(auth);

    // Configure Amplify with generated outputs
    await Amplify.configure(amplifyConfig);

    safePrint('Successfully configured Amplify');
  } catch (e) {
    safePrint('Error configuring Amplify: $e');
  }
}

class MainApp extends StatelessWidget {
  const MainApp({super.key});
  
  @override
  Widget build(BuildContext context) {
    // API Gateway URL (from CDK deployment)
    const apiBaseUrl = 'https://pruvu7zyo6.execute-api.us-east-1.amazonaws.com';

    // Initialize repositories and use cases
    final authRepository = AmplifyAuthRepository();
    final getCurrentUserUseCase = GetCurrentUserUseCase(authRepository);
    final loginUseCase = LoginUseCase(authRepository);
    final logoutUseCase = LogoutUseCase(authRepository);
    final signupUseCase = SignupUseCase(authRepository);
    final confirmSignupUseCase = ConfirmSignupUseCase(authRepository);
    final resendConfirmationCodeUseCase = ResendConfirmationCodeUseCase(authRepository);

    // Catalog (HTTP - Microservices Backend)
    final catalogRepository = HttpCatalogRepository(baseUrl: apiBaseUrl);
    final listBooksUseCase = ListBooksUseCase(catalogRepository);

    // Lending (HTTP - Microservices Backend)
    final lendingRepository = HttpLendingRepository(baseUrl: apiBaseUrl);
    final borrowBookUseCase = BorrowBookUseCase(lendingRepository);
    final getActiveLoansUseCase = GetActiveLoansUseCase(lendingRepository);
    final returnBookUseCase = ReturnBookUseCase(lendingRepository);
    
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => ThemeProvider(),
        ),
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
        // Catalog Provider (HTTP - Microservices)
        ChangeNotifierProvider(
          create: (_) => CatalogProvider(listBooksUseCase),
        ),
        // Lending Provider (HTTP - Microservices)
        ChangeNotifierProvider(
          create: (_) => LendingProvider(
            borrowBookUseCase,
            getActiveLoansUseCase,
            returnBookUseCase,
          ),
        ),
      ],
      child: Consumer<ThemeProvider>(
        builder: (context, themeProvider, child) {
          return Consumer<SessionProvider>(
            builder: (context, sessionProvider, child) {
              // Show loading while checking auth status
              if (sessionProvider.isLoading && sessionProvider.currentUser == null) {
                return MaterialApp(
                  theme: AppTheme.lightTheme,
                  darkTheme: AppTheme.darkTheme,
                  themeMode: themeProvider.isDarkMode ? ThemeMode.dark : ThemeMode.light,
                  debugShowCheckedModeBanner: false,
                  home: const Scaffold(
                    body: Center(
                      child: CircularProgressIndicator(),
                    ),
                  ),
                );
              }

              // Reactive navigation based on auth state
              // TODO: Temporarily skip auth for testing backend connection
              return MaterialApp(
                title: 'Library App',
                theme: AppTheme.lightTheme,
                darkTheme: AppTheme.darkTheme,
                themeMode: themeProvider.isDarkMode ? ThemeMode.dark : ThemeMode.light,
                debugShowCheckedModeBanner: false,
                home: const BooksListScreen(), // ⚠️ Auth disabled, testing catalog
                // home: sessionProvider.isLoggedIn ? const HomeScreen() : const LoginScreen(),
              );
            },
          );  
          
        },
      ),
    );
  }
}
