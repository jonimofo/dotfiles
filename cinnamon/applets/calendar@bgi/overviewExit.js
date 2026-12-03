// Same file in calendar@bgi and quick-settings@bgi: an applet cannot require from another
// applet's folder. Keep both copies identical (checked by scripts/cinnamon-applet-copies-test.sh).
// A menu entry that opens a window or an app, used from Scale (the overview): Scale closes
// too, so the window shows. The applet does not depend on the Scale extension: it only
// reads Cinnamon's overview, which is closed outside Scale.
function leaveOverview(overview) {
    if (overview.visible)
        overview.hide();
}
