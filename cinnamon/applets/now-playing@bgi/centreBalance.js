const St = imports.gi.St;
const AsyncHelpers = require('./asyncHelpers');

// Keeps the date in the middle of the screen: Cinnamon centres the panel's centre zone as a
// whole, so an empty actor as wide as the applet stands at the zone's other end. The empty
// actor may shrink to nothing when the panel is full; the date then leaves the middle.
class CentreBalance {
    // @zone: the panel's centre box; @actor: the applet's actor, at the zone's right end.
    constructor(zone, actor) {
        this._actor = actor;
        this._spacer = new St.Widget({ reactive: false, min_width: 0, natural_width: 0 });
        zone.insert_child_at_index(this._spacer, 0);
        // Styles reach the applet's parts after it is on the panel, and again on a theme
        // change: any part that changes size asks for a new layout, followed on the next idle.
        this._later = new AsyncHelpers.IdleCoalescer(() => this.sync());
        this._relayoutId = actor.connect('queue-relayout', () => this._later.schedule());
    }

    // To call after each change of content, so the date does not move for one frame.
    sync() {
        const width = this._actor.visible ? this._actor.get_preferred_width(-1)[1] : 0;
        this._spacer.visible = this._actor.visible;
        if (this._spacer.natural_width !== width)
            this._spacer.natural_width = width;
    }

    destroy() {
        this._actor.disconnect(this._relayoutId);
        this._later.cancel();
        this._spacer.destroy();
    }
}
