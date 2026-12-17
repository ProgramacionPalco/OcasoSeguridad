@echo off
chcp 65001 >nul
title Ocaso Seguridad - Probar en tablet
cd /d "%~dp0"

echo.
echo ==============================================
echo   Ocaso Seguridad - Prueba en tablet (USB)
echo ==============================================
echo.

where adb >nul 2>nul
if errorlevel 1 (
  if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
    set "PATH=%LOCALAPPDATA%\Android\Sdk\platform-tools;%PATH%"
  ) else (
    echo [!] No se encontro adb. Instala Android Studio o "Android SDK Platform-Tools".
    pause
    exit /b 1
  )
)

echo Dispositivos conectados:
adb devices
echo.
echo Si la tablet aparece como "unauthorized", acepta el aviso de depuracion USB en la tablet.
echo.

if not exist node_modules (
  echo Instalando dependencias (solo la primera vez)...
  call npm install
  if errorlevel 1 ( echo [!] Fallo npm install & pause & exit /b 1 )
)

echo.
echo Iniciando la app. Expo instalara "Expo Go" en la tablet si hace falta
echo y abrira Ocaso Seguridad automaticamente.
echo (Deja esta ventana abierta mientras pruebas. Ctrl+C para terminar.)
echo.
call npx expo start --android --localhost
pause
