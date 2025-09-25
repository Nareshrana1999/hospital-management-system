@echo off
echo Starting Hospital Management System...
echo.

echo Checking Docker Desktop...
docker --version
if %errorlevel% neq 0 (
    echo Docker is not installed or not running!
    echo Please install Docker Desktop and start it.
    pause
    exit /b 1
)

echo.
echo Starting services with Docker Compose...
docker-compose -f docker-compose.dev.yml up -d

echo.
echo Waiting for services to start...
timeout /t 10 /nobreak

echo.
echo Checking service status...
docker-compose -f docker-compose.dev.yml ps

echo.
echo ========================================
echo Hospital Management System is starting!
echo ========================================
echo.
echo Access URLs:
echo - Frontend: http://localhost:3000
echo - Backend API: http://localhost:5000
echo - AI Service: http://localhost:8000
echo - MongoDB: localhost:27017
echo - Redis: localhost:6379
echo.
echo To view logs: docker-compose -f docker-compose.dev.yml logs -f
echo To stop: docker-compose -f docker-compose.dev.yml down
echo.
pause
