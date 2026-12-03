const Clutter = imports.gi.Clutter;
const Main = imports.ui.main;
const Mainloop = imports.mainloop;
const UiHelpers = require('./uiHelpers');

// The tray applet: each icon sends its clicks to its app over D-Bus, and the app draws its
// own menu or window, which cannot take its grab while Scale holds the modal one.
const TRAY_APPLET_UUID = 'xapp-status@cinnamon.org';

// The click taken from a tray icon, waiting for Scale to release its grab, or null.
let pendingClick = null;

// Whether a press is taken from the tray: on a tray icon of the kept panel, Scale the only
// grab, and not Ctrl+right click (the applet leaves it to its panel context menu).
function isTrayPressToTake(press) {
    if (!press.onTrayIcon || !press.scaleOnlyModal)
        return false;
    return !(press.isSecondary && press.ctrlHeld);
}

// What a pending click does once Scale's grab is released: @state {isIconShown,
// isScaleVisible, released}. Nothing goes to an icon removed meanwhile, nor while Scale is
// open again; a release still to come is then swallowed, so the app never gets it alone.
function planDelivery(state) {
    if (!state.isIconShown || state.isScaleVisible)
        return { press: false, release: false, swallowRelease: !state.released };
    return { press: true, release: state.released, swallowRelease: false };
}

// The tray icon of a running tray applet on @panelActor whose actor holds @source, with
// its applet, or null. statusIcons is the applet's table of XAppStatusIcon by app.
function findTrayIcon(panelActor, source) {
    for (const applet of Main.AppletManager.getRunningInstancesForUuid(TRAY_APPLET_UUID)) {
        if (!applet.statusIcons || !panelActor.contains(applet.actor))
            continue;
        const icon = Object.values(applet.statusIcons).find(each => each.actor.contains(source));
        if (icon)
            return { applet, icon };
    }
    return null;
}

function isButtonEvent(event, type) {
    return event.type() === Clutter.EventType[type];
}

// Presses on the tray icons of the panel kept in Scale, while Scale is open: the press
// closes Scale and its click goes to the app once the grab is released (PendingClick).
// Captured on the stage, before the icon's own handler sends it over D-Bus.
var TrayClicks = class TrayClicks {
    constructor(panelActor) {
        this._panelActor = panelActor;
        this._id = global.stage.connect('captured-event', (actor, event) => this._onCapturedEvent(event));
    }

    _onCapturedEvent(event) {
        if (pendingClick || !isButtonEvent(event, 'BUTTON_PRESS'))
            return Clutter.EVENT_PROPAGATE;
        const tray = findTrayIcon(this._panelActor, event.get_source());
        const isTaken = isTrayPressToTake({
            onTrayIcon: tray !== null,
            scaleOnlyModal: UiHelpers.isScaleTheOnlyModal(),
            isSecondary: event.get_button() === Clutter.BUTTON_SECONDARY,
            ctrlHeld: (event.get_state() & Clutter.ModifierType.CONTROL_MASK) !== 0,
        });
        if (!isTaken)
            return Clutter.EVENT_PROPAGATE;

        pendingClick = new PendingClick(tray, event.get_button());
        Main.overview.hide();
        return Clutter.EVENT_STOP;
    }

    destroy() {
        if (this._id) {
            global.stage.disconnect(this._id);
            this._id = 0;
        }
    }
};

// A tray click taken in Scale. Scale pops its grab in _hideDone right after emitting
// 'hidden' (_syncInputMode), so the click is delivered in the idle that follows 'hidden'.
// The release seen before then is held and sent after the press; a later one reaches the
// icon's own handler, after the press too. Connected before Main.overview.hide(): without
// animations, 'hidden' comes inside that call.
var PendingClick = class PendingClick {
    constructor(tray, button) {
        this._tray = tray;
        this._button = button;
        this._released = false;
        this._swallowRelease = false;
        this._idleId = 0;
        this._captureId = global.stage.connect('captured-event', (actor, event) => this._onCapturedEvent(event));
        this._hiddenId = Main.overview.connect('hidden', () => this._onHidden());
    }

    _onCapturedEvent(event) {
        if (!isButtonEvent(event, 'BUTTON_RELEASE') || event.get_button() !== this._button)
            return Clutter.EVENT_PROPAGATE;
        if (this._swallowRelease) {
            this.destroy();
            return Clutter.EVENT_STOP;
        }
        if (this._released)
            return Clutter.EVENT_PROPAGATE;
        this._released = true;
        return Clutter.EVENT_STOP;
    }

    _onHidden() {
        Main.overview.disconnect(this._hiddenId);
        this._hiddenId = 0;
        this._idleId = Mainloop.idle_add(() => {
            this._idleId = 0;
            this._deliver();
            return false;
        });
    }

    _deliver() {
        const { applet, icon } = this._tray;
        const plan = planDelivery({
            isIconShown: Object.values(applet.statusIcons || {}).includes(icon),
            isScaleVisible: Main.overview.visible,
            released: this._released,
        });
        try {
            this._send(icon, plan);
        } catch (e) {
            UiHelpers.logFailure(`tray click: sending button ${this._button} to ${icon.name}`, e);
        }
        if (plan.swallowRelease)
            this._swallowRelease = true;
        else
            this.destroy();
    }

    // As the icon's onButtonPressEvent and onButtonReleaseEvent. The event's own time
    // predates Scale's ungrab, and X refuses a grab older than the last one: the app gets
    // the server's time now.
    _send(icon, plan) {
        const time = global.display.get_current_time_roundtrip();
        const [x, y, o] = icon.getEventPositionInfo(icon.actor);
        if (plan.press)
            icon.proxy.call_button_press(x, y, this._button, time, o, null, null);
        if (plan.release)
            icon.proxy.call_button_release(x, y, this._button, time, o, null, null);
    }

    destroy() {
        if (pendingClick === this)
            pendingClick = null;
        if (this._captureId) {
            global.stage.disconnect(this._captureId);
            this._captureId = 0;
        }
        if (this._hiddenId) {
            Main.overview.disconnect(this._hiddenId);
            this._hiddenId = 0;
        }
        if (this._idleId) {
            Mainloop.source_remove(this._idleId);
            this._idleId = 0;
        }
    }
};

// The extension stops: a click still waiting is dropped.
function disable() {
    if (pendingClick)
        pendingClick.destroy();
}
