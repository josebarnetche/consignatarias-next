@echo off
REM local-nea-fetch.bat — corre el fetch de Entre Surcos/Rosgan desde tu IP de Corrientes
REM y commitea remates-local-nea.json. Pensado para Windows Task Scheduler.
REM
REM Registrar (correr UNA vez en PowerShell, dos veces al día 08:30 y 13:30):
REM   schtasks /Create /TN "consignatarias-nea-fetch" /TR "C:\Users\Usuario\consignatarias\scripts\local-nea-fetch.bat" /SC DAILY /ST 08:30 /F
REM   schtasks /Create /TN "consignatarias-nea-fetch-pm" /TR "C:\Users\Usuario\consignatarias\scripts\local-nea-fetch.bat" /SC DAILY /ST 13:30 /F
REM Quitar:   schtasks /Delete /TN "consignatarias-nea-fetch" /F
REM
REM Respeta el kill-switch AGENT_STOP. Va ANTES de node a proposito: todo el
REM commit y el push a origin/main vive adentro de local-nea-fetch.mjs, y de ahi
REM sale el workflow que actualiza el sitio publico. Si la guarda estuviera mas
REM abajo, el kill-switch no frenaria la unica parte de esta tarea que publica.

if exist "C:\Users\Usuario\AGENT_STOP" (
  echo [%DATE% %TIME%] AGENT_STOP presente, no corre >> "%TEMP%\consignatarias-nea-fetch.log"
  exit /b 0
)

cd /d C:\Users\Usuario\consignatarias
node scripts\local-nea-fetch.mjs >> "%TEMP%\consignatarias-nea-fetch.log" 2>&1
