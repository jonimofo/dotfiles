const Main = imports.ui.main;
const UiHelpers = require('./uiHelpers');
const AppletZones = require('./appletZones');

const HOTKEY_NAME = 'scale-wheel-switch-toggle-scale';
// Cinnamon keybinding string: two bindings separated by '::'. A bare modifier fires when
// it is tapped alone, so Super+<key> shortcuts keep working (the Menu applet's default).
const HOTKEY_BINDINGS = 'Super_L::Super_R';
// Scale closes itself when Super is released: a second trigger from the same tap
// must not open it again.
const REOPEN_GUARD_MS = 300;
// Scale's grab plus the grab of an applet menu opened from its panel copy.
const MODALS_WITH_APPLET_MENU = 2;

let hidingId = 0;
let lastHideTime = 0;

// What Super does.
var SuperAction = {
    NONE: 'none',
    SHOW: 'show',
    HIDE: 'hide',
    CLOSE_MENU_AND_HIDE: 'close-menu-and-hide',
};

// @state: {expoVisible, scaleOnlyModal, nothingModal, msSinceHide, appletMenuAboveScale}.
// An applet menu opened from Scale's panel copy is the only grab Super goes through: it
// closes with Scale, as in GNOME. Any other menu, dialog or drag keeps Super off.
function getSuperAction(state) {
    // Expo closes itself on Super (Main._stageEventHandler).
    if (state.expoVisible)
        return SuperAction.NONE;
    if (state.scaleOnlyModal)
        return SuperAction.HIDE;
    if (state.appletMenuAboveScale)
        return SuperAction.CLOSE_MENU_AND_HIDE;
    if (state.nothingModal && state.msSinceHide >= REOPEN_GUARD_MS)
        return SuperAction.SHOW;
    return SuperAction.NONE;
}

function toggleScale() {
    const openMenu = AppletZones.findOpenAppletMenu();
    const action = getSuperAction({
        expoVisible: Main.expo.visible,
        scaleOnlyModal: UiHelpers.isScaleTheOnlyModal(),
        nothingModal: UiHelpers.isNothingModal(),
        msSinceHide: Date.now() - lastHideTime,
        appletMenuAboveScale: Main.overview.visible && Main.modalCount === MODALS_WITH_APPLET_MENU && openMenu !== null,
    });
    if (action === SuperAction.CLOSE_MENU_AND_HIDE)
        openMenu.close(false);
    if (action === SuperAction.HIDE || action === SuperAction.CLOSE_MENU_AND_HIDE)
        Main.overview.hide();
    else if (action === SuperAction.SHOW)
        Main.overview.show();
}

function enable() {
    if (hidingId)
        return;

    hidingId = Main.overview.connect('hiding', () => { lastHideTime = Date.now(); });
    // addHotKey keeps the old callback when the name and keys are already registered.
    Main.keybindingManager.removeHotKey(HOTKEY_NAME);
    const isBound = Main.keybindingManager.addHotKey(HOTKEY_NAME, HOTKEY_BINDINGS, toggleScale);
    if (!isBound)
        global.logError(`[scale-wheel-switch] Super is already bound elsewhere (Menu applet?): see cinnamon/README.md`);
}

function disable() {
    Main.keybindingManager.removeHotKey(HOTKEY_NAME);
    if (hidingId) {
        Main.overview.disconnect(hidingId);
        hidingId = 0;
    }
}
