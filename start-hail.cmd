@echo off
title Hail
cd /d "%~dp0"
echo Keep this window open while you use the site.
start "" http://localhost:5500
node tools\serve.mjs
pause
