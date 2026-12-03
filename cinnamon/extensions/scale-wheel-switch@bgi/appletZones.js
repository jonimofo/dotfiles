const Clutter = imports.gi.Clutter;
const St = imports.gi.St;
const Main = imports.ui.main;
const EscapeGuard = require('./escapeGuard');

// The panel applets whose menu opens from the panel copy in Scale. Every other applet of
// the copy takes no click.
const MENU_APPLET_UUIDS = ['calendar@bgi', 'quick-settings@bgi'];
// The applet's own hover look, which the copy shows: the real panel takes no pointer event
// while Scale hides it.
const HOVER_PSEUDO_CLASS = 'hover';

// The running applets of MENU_APPLET_UUIDS.
function findMenuApplets() {
    const applets = [];
    for (const uuid of MENU_APPLET_UUIDS)
        applets.push(...Main.AppletManager.getRunningInstancesForUuid(uuid));
    return applets;
}

// The menu of one of MENU_APPLET_UUIDS that is open, or null.
function findOpenAppletMenu() {
    const applet = findMenuApplets().find(candidate => candidate.menu && candidate.menu.isOpen);
    return applet ? applet.menu : null;
}

// @box inside @container, both {x, y, width, height}: an applet of the copied panel, not
// one of another panel.
function isInsideBox(box, container) {
    return box.width > 0 && box.height > 0 &&
        box.x >= container.x && box.y >= container.y &&
        box.x + box.width <= container.x + container.width &&
        box.y + box.height <= container.y + container.height;
}

// An applet's stage @box, in the coordinates of a parent placed at @origin {x, y}.
function getZoneBox(box, origin) {
    return { x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height };
}

// A left button release on a zone: whether it is a click on its applet. While an applet
// menu is open, its grab takes the press and closes the menu, so the zone never sees it:
// a release after the press closed this zone's own menu is the second click that closes
// it, after the press closed the other applet's menu it opens this one. A release without
// any press (a drag from elsewhere) is no click.
function isZoneClick(pressSeen, closedByPress, applet) {
    if (pressSeen)
        return true;
    return closedByPress !== null && closedByPress !== applet;
}

function isButtonPress(event) {
    return Boolean(event) && event.type() === Clutter.EventType.BUTTON_PRESS;
}

// One reactive zone over each applet of MENU_APPLET_UUIDS in the panel copy, inside its
// click blocker: a left click calls the applet's own on_applet_clicked(), as a click on
// the real panel does. The applet's menu belongs to its own PopupMenuManager, whose grab
// on top of Scale's closes the menu on a click outside it and stops that click there, and
// on Escape. The release of that Escape is swallowed here, so Scale stays.
var AppletZones = class AppletZones {
    // @parent: the click blocker, at @origin {x, y} on the stage. @panelBox: the copied
    // panel's stage box. @boxOf(actor): an actor's stage box.
    constructor(parent, origin, panelBox, boxOf) {
        this._zones = [];
        this._menuIds = [];
        this._pressedZone = null;
        this._closedByPress = null;
        this._escapeGuard = new EscapeGuard.EscapeGuard(() => findOpenAppletMenu() !== null);

        for (const applet of findMenuApplets()) {
            if (!applet.actor || !applet.actor.visible || !applet.menu)
                continue;
            const box = boxOf(applet.actor);
            if (isInsideBox(box, panelBox))
                this._addZone(parent, applet, getZoneBox(box, origin));
        }
    }

    _addZone(parent, applet, box) {
        const zone = new St.Widget({ reactive: true, x: box.x, y: box.y, width: box.width, height: box.height });
        const entry = { zone, applet };
        zone.connect('button-press-event', (actor, event) => this._onPress(entry, event));
        zone.connect('button-release-event', (actor, event) => this._onRelease(entry, event));
        zone.connect('enter-event', () => this._setHover(applet, true));
        zone.connect('leave-event', () => {
            this._setHover(applet, false);
            if (this._pressedZone === entry)
                this._pressedZone = null;
        });
        parent.add_actor(zone);
        this._zones.push(entry);

        const menuId = applet.menu.connect('open-state-changed', (menu, isOpen) => this._onMenuOpenState(applet, isOpen));
        this._menuIds.push({ menu: applet.menu, id: menuId });
    }

    _onPress(entry, event) {
        this._closedByPress = null;
        this._pressedZone = event.get_button() === Clutter.BUTTON_PRIMARY ? entry : null;
        return Clutter.EVENT_STOP;
    }

    _onRelease(entry, event) {
        const pressSeen = this._pressedZone === entry;
        const closedByPress = this._closedByPress;
        this._pressedZone = null;
        this._closedByPress = null;
        if (event.get_button() === Clutter.BUTTON_PRIMARY && isZoneClick(pressSeen, closedByPress, entry.applet))
            entry.applet.on_applet_clicked(event);
        return Clutter.EVENT_STOP;
    }

    // The grab blocks the zones' enter and leave events while a menu is open: the hover
    // look follows the pointer again once it closes.
    _onMenuOpenState(applet, isOpen) {
        if (isOpen) {
            this._closedByPress = null;
            this._escapeGuard.arm();
            return;
        }
        this._closedByPress = isButtonPress(Clutter.get_current_event()) ? applet : null;
        this._escapeGuard.menuClosed();
        for (const { zone, applet: zoneApplet } of this._zones)
            this._setHover(zoneApplet, zone.has_pointer);
    }

    _setHover(applet, isHovered) {
        if (isHovered)
            applet.actor.add_style_pseudo_class(HOVER_PSEUDO_CLASS);
        else
            applet.actor.remove_style_pseudo_class(HOVER_PSEUDO_CLASS);
    }

    // The zones go with the click blocker that holds them; the applets keep no hover look.
    destroy() {
        // A menu destroyed with its applet has already dropped its handlers.
        for (const { menu, id } of this._menuIds) {
            if (menu.signalHandlerIsConnected(id))
                menu.disconnect(id);
        }
        this._menuIds = [];
        for (const { zone, applet } of this._zones) {
            this._setHover(applet, false);
            zone.destroy();
        }
        this._zones = [];
        this._escapeGuard.disarm();
    }
};
