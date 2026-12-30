const Cinnamon = imports.gi.Cinnamon;
const Clutter = imports.gi.Clutter;
const Pango = imports.gi.Pango;
const St = imports.gi.St;
const Constants = require('./constants');
const UiHelpers = require('./uiHelpers');

// The parts the panel and the menu rows share.

const BAR_ON_STYLE_CLASS = 'now-playing-bar-on';

// Text that comes from a player: always plain, never markup, cut at its style's max-width.
function plainLabel(styleClass) {
    const label = new St.Label({ style_class: styleClass, y_align: Clutter.ActorAlign.CENTER });
    label.clutter_text.use_markup = false;
    label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
    return label;
}

function appIcon(styleClass) {
    return new St.Icon({ icon_type: St.IconType.FULLCOLOR, style_class: styleClass, y_align: Clutter.ActorAlign.CENTER });
}

// The icon of the application @desktopEntry names (the player's DesktopEntry), else a generic
// player icon.
function setAppIcon(icon, desktopEntry) {
    const app = desktopEntry
        ? Cinnamon.AppSystem.get_default().lookup_app(`${desktopEntry}${Constants.MEDIA_DESKTOP_FILE_SUFFIX}`)
        : null;
    const info = app ? app.get_app_info() : null;
    const gicon = info ? info.get_icon() : null;
    if (gicon)
        icon.gicon = gicon;
    else
        icon.icon_name = Constants.FALLBACK_PLAYER_ICON;
}

// @bar in @accent (a CSS colour, or null for the stylesheet's) when @on, else clear (its
// space kept, so the text never moves).
function setBar(bar, on, accent) {
    UiHelpers.setStyleClass(bar, BAR_ON_STYLE_CLASS, on);
    bar.set_style(UiHelpers.backgroundStyle(on ? accent : null));
}
