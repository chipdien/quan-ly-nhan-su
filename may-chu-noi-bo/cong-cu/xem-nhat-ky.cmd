@echo off
chcp 65001 >nul
net session >nul 2>&1 || (powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs" & exit /b)
set "G=%~dp0.."
set "NODE_NO_WARNINGS=1"
set "NK=%ProgramData%\QuanLyNhanSu\nhat-ky"
title Xem nhat ky - Quan ly nhan su
if not exist "%NK%\" (
  echo Chua co thu muc nhat ky: %NK%
  echo.
  echo Dich vu QuanLyNhanSu co the chua tung chay. Hay chay lai bo cai, hoac xem HUONG-DAN.txt
  echo muc "Gap loi localhost tu choi ket noi".
  echo.
  pause
  exit /b
)
set "CO="
if exist "%NK%\may-chu.log" ( set "CO=1" & start "" notepad "%NK%\may-chu.log" )
for %%F in ("%NK%\QuanLyNhanSu*.log") do ( set "CO=1" & start "" notepad "%%~fF" )
if not defined CO (
  echo Thu muc nhat ky chua co file nao: %NK%
  echo.
  pause
  exit /b
)
start "" explorer "%NK%"
