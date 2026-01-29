from pathlib import Path
import re

print("Configuring Amplify dependencies for Flutter (Android)...")

def update_versions_gradle(file_path):
    android_version = "8.12.1"
    kotlin_version = "2.2.0"
    try:
        with open(file_path, 'r') as file:
            content = file.read()
        
        content = re.sub(r'(id\("com\.android\.application"\)\s+version\s+)"[^"]+"', rf'\g<1>"{android_version}"', content)
        content = re.sub(r'(id\("org\.jetbrains\.kotlin\.android"\)\s+version\s+)"[^"]+"', rf'\g<1>"{kotlin_version}"', content)
        
        with open(file_path, 'w') as file:
            file.write(content)
        print(f"  - Updated Android/Kotlin versions in {file_path}")
    except Exception as e:
        print(f"  - Error in settings.gradle.kts: {e}")

def update_gradle_distribution(file_path):
    gradle_version = "8.13"
    try:
        with open(file_path, 'r') as file:
            content = file.read()
        
        content = re.sub(r'(distributionUrl=.*?gradle-)([\d.]+)(-all\.zip)', rf'\g<1>{gradle_version}\g<3>', content)
        
        with open(file_path, 'w') as file:
            file.write(content)
        print(f"  - Updated Gradle distribution to {gradle_version}")
    except Exception as e:
        print(f"  - Error in gradle-wrapper.properties: {e}")

def update_java_android_sdk(file_path):
    java_version = "17"
    min_sdk_version = "24"
    try:
        with open(file_path, 'r') as file:
            content = file.read()
        
        # Actualiza javaVersion, source y target compatibility
        content = re.sub(r'(targetCompatibility\s+=\s+JavaVersion\.VERSION_)([^ \n]+)', rf'\g<1>{java_version}', content)
        content = re.sub(r'(sourceCompatibility\s+=\s+JavaVersion\.VERSION_)([^ \n]+)', rf'\g<1>{java_version}', content)
        
        # Actualiza jvmTarget
        content = re.sub(r'(jvmTarget\s+=\s+JavaVersion\.VERSION_)([^.]+)(\.toString\(\))', rf'\g<1>{java_version}\g<3>', content)
        
        # Actualiza minSdk
        content = re.sub(r'(minSdk\s+=\s+).+', rf'\g<1>{min_sdk_version}', content)

        with open(file_path, 'w') as file:
            file.write(content)
        print(f"  - Updated Java {java_version} and minSdk {min_sdk_version} in {file_path}")
    except Exception as e:
        print(f"  - Error in build.gradle.kts: {e}")

def network_permission_android(file_path):    
    internet_permission = '<uses-permission android:name="android.permission.INTERNET"/>'
    try:
        with open(file_path, 'r') as file:
            content = file.read()
        
        if internet_permission not in content:
            # Usamos re.sub para insertar después del tag <manifest>
            content = re.sub(
                r'(<manifest xmlns:android="http://schemas\.android\.com/apk/res/android">)',
                rf'\g<1>\n    {internet_permission}',
                content
            )
            with open(file_path, 'w') as file:
                file.write(content)
            print("  - Added INTERNET permission to AndroidManifest.xml.")
        else:
            print("  - INTERNET permission already exists.")
    except Exception as e:
        print(f"  - Error in AndroidManifest.xml: {e}")

# Rutas de archivos
android_build_file = Path("android/settings.gradle.kts")
gradle_file = Path("android/gradle/wrapper/gradle-wrapper.properties")
android_app_build_file = Path("android/app/build.gradle.kts")
android_manifest_file = Path("android/app/src/main/AndroidManifest.xml")

# Ejecución
if android_build_file.exists(): update_versions_gradle(android_build_file)
if gradle_file.exists(): update_gradle_distribution(gradle_file)
if android_app_build_file.exists(): update_java_android_sdk(android_app_build_file)
if android_manifest_file.exists(): network_permission_android(android_manifest_file)

print("Configuration completed.")
