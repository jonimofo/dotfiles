#!/bin/bash
# Logic tests of the now-playing@bgi applet: which player the panel shows, its texts, the
# date kept in the middle, and the constants shared with quick-settings@bgi. Fakes only: no
# media player, panel or real setting is touched.
# Usage: scripts/cinnamon-now-playing-test.sh (from any directory). Needs gjs.
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
applets_dir="$script_dir/../cinnamon/applets"

gjs "$script_dir/cinnamon-now-playing-test.js" "$applets_dir/now-playing@bgi" "$applets_dir/quick-settings@bgi"
