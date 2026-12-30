#!/bin/bash
# Files copied on purpose into several Cinnamon applets (an applet cannot require from
# another applet's folder) stay byte-identical.
# Usage: scripts/cinnamon-applet-copies-test.sh (from any directory). Needs cmp.
set -euo pipefail

applets_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/../cinnamon/applets" && pwd)"
# Each line: the file name, then the applets that hold a copy.
readonly COPIES=(
    "overviewExit.js calendar@bgi quick-settings@bgi"
    "asyncHelpers.js quick-settings@bgi now-playing@bgi"
    "mediaControls.js quick-settings@bgi now-playing@bgi"
    "mediaFocus.js quick-settings@bgi now-playing@bgi"
    "mediaModel.js quick-settings@bgi now-playing@bgi"
    "mediaPlayers.js quick-settings@bgi now-playing@bgi"
    "mediaWindows.js quick-settings@bgi now-playing@bgi"
    "mediaWindowTitles.js quick-settings@bgi now-playing@bgi"
    "panelText.js quick-settings@bgi now-playing@bgi"
    "themeColors.js quick-settings@bgi now-playing@bgi"
    "uiHelpers.js quick-settings@bgi now-playing@bgi"
)

check_copies() {
    local file="$1" reference="$2" applet
    shift 2
    for applet in "$@"; do
        if ! cmp -s "$applets_dir/$reference/$file" "$applets_dir/$applet/$file"; then
            printf 'FAIL %s/%s differs from %s/%s\n' "$applet" "$file" "$reference" "$file"
            return 1
        fi
        printf 'PASS %s/%s is identical to %s/%s\n' "$applet" "$file" "$reference" "$file"
    done
}

main() {
    local entry failures=0
    for entry in "${COPIES[@]}"; do
        # shellcheck disable=SC2086 # the entry is a list of words
        if ! check_copies $entry; then
            failures=$((failures + 1))
        fi
    done
    if [[ $failures -gt 0 ]]; then
        printf '%d failure(s)\n' "$failures"
        exit 1
    fi
    printf 'ok: all copies identical\n'
}

main "$@"
