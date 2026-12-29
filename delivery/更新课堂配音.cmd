@echo off
chcp 65001 >nul
cd /d "%~dp0.."
call npm.cmd run voices
if errorlevel 1 goto failed
call npm.cmd run build
if errorlevel 1 goto failed
echo 已更新课堂。请重启局域网课堂并刷新原来的平板地址。
pause
exit /b 0
:failed
echo 更新未完成，请检查上面的文件名或错误提示。
pause
exit /b 1
