@echo off
cd /d "%~dp0"
java -jar CodeTrack.jar
if errorlevel 1 pause
