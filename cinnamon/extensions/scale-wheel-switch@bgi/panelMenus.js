const Clutter = imports.gi.Clutter;
const Main = imports.ui.main;
const EscapeGuard = require('./escapeGuard');

// The Menu applet: an app started from it closes Scale, as a window opened from the dock.
const MENU_APPLET_UUID = 'menu@cinnamon.org';
// Keys that activate the selected entry of a Cinnamon menu (SimpleMenuItem._onKeyPressEvent
// and PopupBaseMenuItem).
const ACTIVATION_KEYS = [Clutter.KEY_Return, Clutter.KEY_KP_Enter, Clutter.KEY_space];

// The last opened of @menuStack (global.menuStack: every PopupMenu open now, in opening
// order) whose getPanel() is @panelActor, or null. getPanel() walks up from the menu's
// source actor to the actor named 'panel': applet menus, applet and panel context menus,
// the window list's menus. The dock menu, dialogs and other panels' menus are not.
function findPanelMenu(menuStack, panelActor) {
    for (let i = (menuStack || []).length - 1; i >= 0; i--) {
        const menu = menuStack[i];
        if (menu.sourceActor && menu.getPanel() === panelActor)
            return menu;
    }
    return null;
}

// @event, the event being handled when a menu closed: an entry of @menuActor activated.
// A click outside closes the menu on the press (PopupMenuManager._onEventCapture), or on a
// release outside it; a click on the applet closes it on the press; Escape is no
// activation key.
function isMenuActivation(event, menuActor) {
    if (!event || !menuActor.contains(event.get_source()))
        return false;
    const type = event.type();
    if (type === Clutter.EventType.BUTTON_RELEASE)
        return true;
    return type === Clutter.EventType.KEY_PRESS && ACTIVATION_KEYS.includes(event.get_key_symbol());
}

// The menus of the panel kept shown in Scale, while Scale is open: Escape closes only the
// open menu (the guard stays armed, since any applet may open one), and an entry of the
// Menu applet closes Scale once its menu has closed, grab released.
var PanelMenus = class PanelMenus {
    constructor(panelActor) {
        this._panelActor = panelActor;
        this._menuIds = [];
        this._escapeGuard = new EscapeGuard.EscapeGuard(() => this.findOpenMenu() !== null, true);
        this._escapeGuard.arm();
        this._watchMenuApplets();
    }

    findOpenMenu() {
        return findPanelMenu(global.menuStack, this._panelActor);
    }

    _watchMenuApplets() {
        for (const applet of Main.AppletManager.getRunningInstancesForUuid(MENU_APPLET_UUID)) {
            if (!applet.menu || !this._panelActor.contains(applet.actor))
                continue;
            const menu = applet.menu;
            const id = menu.connect('open-state-changed', (source, isOpen) => {
                if (!isOpen && isMenuActivation(Clutter.get_current_event(), menu.actor))
                    Main.overview.hide();
            });
            this._menuIds.push({ menu, id });
        }
    }

    destroy() {
        // A menu destroyed with its applet has already dropped its handlers.
        for (const { menu, id } of this._menuIds) {
            if (menu.signalHandlerIsConnected(id))
                menu.disconnect(id);
        }
        this._menuIds = [];
        this._escapeGuard.disarm();
    }
};
