#!/bin/sh
for pair in "8767 /home/claude/gwakju" "8768 /home/claude/guju"; do set -- $pair; curl -s -o /dev/null localhost:$1 || (cd $2 && setsid nohup python3 -m http.server $1 >/dev/null 2>&1 &); done; sleep 1
