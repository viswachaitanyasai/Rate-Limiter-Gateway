@echo off
REM Start backend
start "" cmd /k "cd /d E:\projects\rate-limiter\04-dashboard-backend && npm run dev"

REM Start gateway
start "" cmd /k "cd /d E:\projects\rate-limiter\02-gateway && npm run dev"

REM Start dummy server
start "" cmd /k "cd /d E:\projects\rate-limiter\03-dummy-server && npm run dev"

REM Start frontend
start "" cmd /k "cd /d E:\projects\rate-limiter\05-dashboard-frontend && npm run dev"