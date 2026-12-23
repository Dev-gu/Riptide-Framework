@echo off
rem Builds build\Starter.asi. Double-click it. Needs Visual Studio (Community is free) or its Build Tools, with
rem "Desktop development with C++".
setlocal EnableExtensions
cd /d "%~dp0"
echo %CMDCMDLINE% | findstr /I /C:"/c " >nul && set "PAUSE_AT_END=1"
set "SDK=%~dp0..\riptide\sdk\vicehook"
where cl >nul 2>&1 && goto have_cl
set "VCVARS="
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if not exist "%VSWHERE%" goto no_vswhere
setlocal EnableDelayedExpansion
for /f "usebackq delims=" %%I in (`""!VSWHERE!" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath"`) do if exist "%%I\VC\Auxiliary\Build\vcvars64.bat" set "VCVARS=%%I\VC\Auxiliary\Build\vcvars64.bat"
endlocal & set "VCVARS=%VCVARS%"
:no_vswhere
if not defined VCVARS (
  echo Visual Studio's C++ compiler was not found. Install "Desktop development with C++" and run this again.
  goto fail
)
call "%VCVARS%" >nul
:have_cl
if not exist build mkdir build
lib /nologo /machine:x64 /def:"%SDK%\ViceHook.def" /out:build\ViceHook.lib >nul || goto fail
cl /nologo /std:c++17 /O2 /EHsc /MT /LD /utf-8 /W3 /I"%SDK%\inc" /Fobuild\ src\main.cpp /link /LIBPATH:build ViceHook.lib user32.lib /OUT:build\Starter.asi || goto fail
echo.
echo Built build\Starter.asi. Copy it into your mods folder, next to ViceHook.dll.
goto done
:fail
echo Build stopped.
set "FAILED=1"
:done
if defined PAUSE_AT_END pause
if defined FAILED exit /b 1
exit /b 0
