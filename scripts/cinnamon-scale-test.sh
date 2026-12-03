#!/bin/bash
# Logic tests of the scale-wheel-switch@bgi Scale overview: the search blocks clicks on the
# other screens, a middle click on a window does nothing, drop highlights are cleared after
# a fast drop, dock icon size at 2x display scaling, no bar left after a failing constructor,
# the fit-to-width rule, the top panel kept in Scale (its space, the fallbacks, its state
# after every exit), a thumbnail click that enters its workspace and closes Scale, a
# thumbnail drag that reorders the workspaces, the dock icon menu (entries, place,
# lifecycle, Close), the shared Escape guard, the kept panel's menus (Escape, the Menu
# applet closing Scale, the wheel), the tray icon clicks sent to the app once Scale has
# closed, and Super. Runs
# on fake actors and a fake overview, no running Cinnamon is touched.
# Usage: scripts/cinnamon-scale-test.sh (from any directory). Needs gjs.
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
extension_dir="$script_dir/../cinnamon/extensions/scale-wheel-switch@bgi"
gjs "$script_dir/cinnamon-scale-test.js" "$extension_dir"
