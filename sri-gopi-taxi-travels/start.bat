@echo off
title Sri Gopi Taxi Travels - Booking Server
echo Starting Sri Gopi Taxi Travels full-stack booking server...
echo Public Website : http://localhost:8000
echo Admin Dashboard: http://localhost:8000/admin
echo Default Admin  : admin / Gopi@2026
echo.
start "" "http://localhost:8000"
python server.py
pause
