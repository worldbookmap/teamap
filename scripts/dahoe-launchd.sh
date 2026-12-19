#!/bin/zsh
# 다회 일정 자동 갱신을 맥에 등록합니다: launchd 가 10분마다 npm run dahoe:run 을 부르고,
# 그 프로그램이 「지금 갱신」 요청이나 월·수·금 일정을 보고 /dahoe 를 실행합니다.
#   scripts/dahoe-launchd.sh install     등록 (다시 하면 새로 등록)
#   scripts/dahoe-launchd.sh uninstall   해제
#   scripts/dahoe-launchd.sh status      상태와 최근 기록
set -euo pipefail

LABEL=com.teamap.dahoe
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
LOGDIR="$REPO/.cache/dahoe"
DOMAIN="gui/$(id -u)"

case "${1:-install}" in
  install)
    mkdir -p "$LOGDIR" "$(dirname "$PLIST")"
    NPM="$(command -v npm)"
    CLAUDE="$(command -v claude)"
    cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$NPM</string><string>run</string><string>-s</string><string>dahoe:run</string>
  </array>
  <key>WorkingDirectory</key><string>$REPO</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>$PATH</string>
    <key>CLAUDE_BIN</key><string>$CLAUDE</string>
  </dict>
  <key>StartInterval</key><integer>600</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOGDIR/launchd.log</string>
  <key>StandardErrorPath</key><string>$LOGDIR/launchd.log</string>
</dict>
</plist>
PLIST
    launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
    launchctl bootstrap "$DOMAIN" "$PLIST"
    echo "등록했어요: 10분마다 확인 (월·수·금 오전 9시 이후 자동 갱신, 웹의 「지금 갱신」 요청)."
    echo "기록: $LOGDIR/launchd.log"
    ;;
  uninstall)
    launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"
    echo "해제했어요."
    ;;
  status)
    launchctl print "$DOMAIN/$LABEL" 2>/dev/null | grep -E "state|last exit|run interval" || echo "등록되어 있지 않아요."
    tail -n 5 "$LOGDIR/launchd.log" 2>/dev/null || true
    ;;
  *)
    echo "사용법: $0 install | uninstall | status" >&2
    exit 1
    ;;
esac
