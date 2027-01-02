cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; ./samguk_dev/field/build.sh; python3 samguk_dev/stamp_sw.py; git add -A samguk samguk_dev; git commit -qm "$1

Co-Authored-By: Claude <noreply@anthropic.com>" 2>&1|tail -3; git fetch -q origin main && git rebase -q origin/main && git -c push.negotiate=true push -q origin HEAD:main; git log -1 --oneline; git ls-remote origin main
