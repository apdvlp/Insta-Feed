@echo off
title InstaFeed Runner
echo ========================================================
echo Starting InstaFeed Platform Services
echo ========================================================

start "InstaFeed Backend (Port 8000)" cmd /k "cd backend && python -m uvicorn app.main:app --reload --port 8000"
start "InstaFeed Unified Web App (Port 5173)" cmd /k "cd frontend && npm run dev"

echo.
echo All services are launching:
echo - Backend API:        http://127.0.0.1:8000
echo - User Social Feed:   http://localhost:5173
echo - Admin Console:      http://localhost:5173/admin
echo.
pause
