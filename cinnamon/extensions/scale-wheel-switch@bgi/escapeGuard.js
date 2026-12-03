const Clutter = imports.gi.Clutter;

// One step of the guard for a key event: @escapePressed is the state before the event,
// @key {isPress, isEscape}, @isMenuOpen whether the guarded menu is still open. Returns the
// new state, whether the event stops there, and whether the guard is done.
function stepEscapeGuard(escapePressed, key, isMenuOpen) {
    if (!key.isEscape) {
        // Another key once the menu is gone: the stroke is over, the guard has no more use.
        if (key.isPress && !isMenuOpen)
            return { escapePressed: false, stop: false, done: true };
        return { escapePressed: key.isPress ? false : escapePressed, stop: false, done: false };
    }
    // The open menu takes the press and closes.
    if (isMenuOpen)
        return { escapePressed: key.isPress ? true : escapePressed, stop: false, done: false };
    if (!escapePressed)
        return { escapePressed, stop: false, done: false };
    // A repeated press is part of the same stroke; the release ends it.
    return { escapePressed, stop: true, done: !key.isPress };
}

function isKeyEvent(event) {
    const type = event.type();
    return type === Clutter.EventType.KEY_PRESS || type === Clutter.EventType.KEY_RELEASE;
}

// A Cinnamon menu above Scale closes on Escape's press; the release would then reach Scale,
// which closes on an Escape release. The guard swallows the rest of that key stroke, so
// Escape closes only the menu.
var EscapeGuard = class EscapeGuard {
    // @isMenuOpen(): whether the guarded menu is open. @keepArmed: the guard stays on the
    // stage once a stroke is over, for menus it is not told about (any menu of a panel).
    constructor(isMenuOpen, keepArmed = false) {
        this._isMenuOpen = isMenuOpen;
        this._keepArmed = keepArmed;
        this._id = 0;
        this._escapePressed = false;
    }

    // A guarded menu has opened.
    arm() {
        this._escapePressed = false;
        if (!this._id)
            this._id = global.stage.connect('captured-event', (actor, event) => this._onCapturedEvent(event));
    }

    // The menu has closed: the guard stays only when Escape closed it, until the release.
    menuClosed() {
        if (!this._escapePressed)
            this.disarm();
    }

    _onCapturedEvent(event) {
        if (!isKeyEvent(event))
            return Clutter.EVENT_PROPAGATE;

        const key = {
            isPress: event.type() === Clutter.EventType.KEY_PRESS,
            isEscape: event.get_key_symbol() === Clutter.KEY_Escape,
        };
        const step = stepEscapeGuard(this._escapePressed, key, this._isMenuOpen());
        this._escapePressed = step.escapePressed;
        if (step.done && this._keepArmed)
            this._escapePressed = false;
        else if (step.done)
            this.disarm();
        return step.stop ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE;
    }

    disarm() {
        this._escapePressed = false;
        if (this._id) {
            global.stage.disconnect(this._id);
            this._id = 0;
        }
    }
};
