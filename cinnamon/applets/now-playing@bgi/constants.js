// Every label, icon name and limit of the applet, in one place. The media, name and theme
// constants have the names quick-settings@bgi gives them: the modules copied from it
// (see scripts/cinnamon-applet-copies-test.sh) read them from here.

const LOG_PREFIX = 'now-playing@bgi';

// The panel zone whose middle the date keeps (see CentreBalance).
const CENTRE_ZONE = 'center';

// A pause shorter than this is a player changing track (see PlayerChoice).
const TRACK_CHANGE_PAUSE_MS = 2000;

// For a player whose application is not known.
const FALLBACK_PLAYER_ICON = 'multimedia-player';

// Opacity, out of 255, of the buttons the player does not offer.
const INACTIVE_OPACITY = 160;
const FULL_OPACITY = 255;

const THEME_TILE_COLOR = '-slider-background-color';
const THEME_TILE_CHECKED_COLOR = '-slider-active-background-color';
// The theme's class for sliders, which carries the two colours above.
const THEME_SLIDER_CLASS = 'slider';

const PANEL_NAME_MAX = 16;
const PANEL_NAME_ELLIPSIS = '…';
const PANEL_NAME_MORE_PREFIX = ' +';

const DBUS_PROPERTIES_INTERFACE = 'org.freedesktop.DBus.Properties';
const MPRIS_NAME_PREFIX = 'org.mpris.MediaPlayer2.';
const MPRIS_PATH = '/org/mpris/MediaPlayer2';
const MPRIS_ROOT_INTERFACE = 'org.mpris.MediaPlayer2';
const MPRIS_PLAYER_INTERFACE = 'org.mpris.MediaPlayer2.Player';
const MPRIS_PLAYING = 'Playing';
const MPRIS_PAUSED = 'Paused';
const DBUS_DAEMON = { name: 'org.freedesktop.DBus', path: '/org/freedesktop/DBus', iface: 'org.freedesktop.DBus' };
// The D-Bus types the media code reads; anything else from a player is ignored.
const MPRIS_TYPES = {
    nameOwnerChanged: '(sss)',
    propertiesChanged: '(sa{sv}as)',
    listNames: '(as)',
    nameOwner: '(s)',
    processId: '(u)',
    getAll: '(a{sv})',
    properties: {
        Identity: 's',
        Metadata: 'a{sv}',
        PlaybackStatus: 's',
        CanControl: 'b',
        CanGoPrevious: 'b',
        CanGoNext: 'b',
        CanPlay: 'b',
        CanPause: 'b',
        CanRaise: 'b',
        DesktopEntry: 's',
    },
};
// A click on the text brings the player's window to the front: the window of the
// application named by DesktopEntry (this suffix makes its desktop file id), else a window
// of the player's process, else MPRIS Raise. The text's accessible name: this, then the
// player name.
const MEDIA_DESKTOP_FILE_SUFFIX = '.desktop';
const MEDIA_RAISE_METHOD = 'Raise';
const MEDIA_FOCUS_LABEL = 'Show';
// A player's error text in the log is cut to this many characters.
const MEDIA_ERROR_TEXT_MAX = 120;
// One player shows at a time; it is chosen among this many.
const MEDIA_MAX_PLAYERS = 10;
// Cut lengths, in characters, for the tooltip; on the panel the text ellipsizes at the
// stylesheet's max-width.
const MEDIA_TITLE_MAX = 200;
const MEDIA_ARTIST_MAX = 100;
const MEDIA_PLAYER_NAME_MAX = 40;
const MEDIA_ARTIST_SEPARATOR = ', ';
// Nothing after the artist in a block's text: the panel shows the artist last.
const MEDIA_PLAYER_SEPARATOR = '';
// Between the title and the artist, and before the player name in the tooltip.
const TEXT_SEPARATOR = ' · ';
// The buttons, left to right: the keys of MediaModel.buttonStates().
const MEDIA_BUTTON_ORDER = ['previous', 'playPause', 'next'];
// Each button's icon, accessible name and tooltip, MPRIS method (play and pause share the
// middle place).
const MEDIA_BUTTONS = {
    previous: { icon: 'media-skip-backward-symbolic', label: 'Previous', method: 'Previous' },
    play: { icon: 'media-playback-start-symbolic', label: 'Play', method: 'PlayPause' },
    pause: { icon: 'media-playback-pause-symbolic', label: 'Pause', method: 'PlayPause' },
    next: { icon: 'media-skip-forward-symbolic', label: 'Next', method: 'Next' },
};
