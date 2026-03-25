@echo off
echo Starting Supabase Auth API Server with kf-test virtual environment...
echo.

REM Activate the virtual environment
call kf-test\Scripts\activate.bat

REM Start the Flask application
python app.py

pause
