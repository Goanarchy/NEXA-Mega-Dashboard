@echo off
title Push Mega Dashboard to GitHub
echo ======================================================================
echo  Uploading NexaTag Master Dashboard ($NEXA) to GitHub
echo  Repository: https://github.com/Goanarchy/NEXA-Mega-Dashboard
echo ======================================================================
echo.
echo Connecting to GitHub and pushing main branch...
echo.
"C:\Users\Andrés Montoya\AppData\Local\Programs\Git\cmd\git.exe" push -u origin main
echo.
if %ERRORLEVEL% EQU 0 (
    echo ======================================================================
    echo  SUCCESS! Repository successfully pushed to GitHub:
    echo  https://github.com/Goanarchy/NEXA-Mega-Dashboard
    echo ======================================================================
) else (
    echo ======================================================================
    echo  If prompted, use your GitHub username (Goanarchy) and Personal Access
    echo  Token (PAT) as password, or authorize via your browser.
    echo ======================================================================
)
echo.
pause
