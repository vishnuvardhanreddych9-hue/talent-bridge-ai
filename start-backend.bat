@echo off
echo.
echo ============================================
echo   SkillBridge AI - Starting Backend
echo ============================================
echo.
cd /d "%~dp0backend"
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000

