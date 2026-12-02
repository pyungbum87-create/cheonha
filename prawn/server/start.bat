@echo off
chcp 65001 >nul
title 大头虾 가족 대결 서버
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 가 없습니다. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행하세요. & pause & exit /b)
echo 서버를 켭니다. 이 창을 닫으면 대결 서버가 꺼집니다.
node server.js
pause
