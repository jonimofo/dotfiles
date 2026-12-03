const Clutter = imports.gi.Clutter;
const St = imports.gi.St;
const Main = imports.ui.main;
const UiHelpers = require('./uiHelpers');
const PanelMenus = require('./panelMenus');
const TrayClicks = require('./trayClicks');

// Panel clocks the fallback band shows, first found first used.
const PANEL_CLOCK_UUIDS = ['calendar@bgi', 'calendar@cinnamon.org'];
const CLOCK_BAND_STYLE_CLASS = 'scale-clock-bar';
// Stage coordinates carry float noise (a panel at y 0.000122, 29.999878 high): snapped to
// the hundredth of a pixel, so a panel on the edge compares equal to the monitor's edge.
const STAGE_SNAP = 100;

// The PanelSpace of the Scale view open now, or null.
let shownSpace = null;

// Stage box {x, y, width, height} of @actor, snapped.
function boxOf(actor) {
    const [x, y] = actor.get_transformed_position();
    const [width, height] = actor.get_transformed_size();
    return snapBox({ x, y, width, height });
}

function snapBox(box) {
    const snap = value => Math.round(value * STAGE_SNAP) / STAGE_SNAP;
    return { x: snap(box.x), y: snap(box.y), width: snap(box.width), height: snap(box.height) };
}

// A panel along the top edge of @monitor, within its width. False for a panel at the bottom
// or on a side, on another monitor, or moved above the screen by autohide.
function isOnTopEdge(box, monitor) {
    return box.y === monitor.y && box.x >= monitor.x && box.x + box.width <= monitor.x + monitor.width;
}

// The first of @panels ({panel, box, isHideable}) on @monitor's top edge that never hides,
// or null. An autohide panel is kept hidden in Scale: Cinnamon hides it while the pointer
// is away, and Scale's top would turn into an empty band.
function findTopPanel(panels, monitor) {
    return panels.find(panel => !panel.isHideable && isOnTopEdge(panel.box, monitor)) || null;
}

// Whether Scale hides the panels now: open, and not yet closing. Cinnamon gives them back
// (enablePanels()) as Scale starts to close, before 'hidden'.
function isScaleHidingPanels(overview) {
    return overview.visible && !overview._hideInProgress;
}

function primaryPanels() {
    return Main.panelManager.getPanelsInMonitor(Main.layoutManager.primaryIndex)
        .map(panel => ({ panel, box: boxOf(panel.actor), isHideable: panel.isHideable() }));
}

// The running panel clock applets' actors.
function findPanelClockActors() {
    const actors = [];
    for (const uuid of PANEL_CLOCK_UUIDS) {
        for (const applet of Main.AppletManager.getRunningInstancesForUuid(uuid)) {
            if (applet.actor)
                actors.push(applet.actor);
        }
    }
    return actors;
}

// The top row of the primary monitor in Scale, which hides the panels: the real top panel
// kept shown and active (PanelSpace), or, without a top panel that stays shown, a
// ClockBand with a copy of the panel clock centred. Null with neither. Both offer
// getHeight() and release().
function createTopRow() {
    const monitor = Main.layoutManager.primaryMonitor;
    const topPanel = findTopPanel(primaryPanels(), monitor);
    if (topPanel)
        return new PanelSpace(monitor, topPanel);

    const [clockActor] = findPanelClockActors();
    return clockActor ? new ClockBand(monitor, clockActor) : null;
}

// The menu of the kept panel open now, or null: Scale is closed or has no kept panel.
function findOpenPanelMenu() {
    return shownSpace ? shownSpace.findOpenMenu() : null;
}

// Whether @actor is part of the panel kept shown in Scale.
function isOnShownPanel(actor) {
    return shownSpace !== null && shownSpace.contains(actor);
}

// Scale's space for the top panel, which stays shown and active above Scale. Scale's
// disablePanels() has just started the panel's fade-out when 'showing' is emitted, in the
// same call, before any frame: Panel.enable() replaces that ease, whose onComplete (the
// hide) never runs, so the panel never fades. The panels sit in Main.uiGroup above
// global.overlay_group, Scale's group: the panel stays on top and takes the pointer, as
// Scale's modal grab is global, not tied to an actor. A click blocker as high as the
// panel, in Scale's group under it, reserves the space and swallows the clicks that miss
// the panel, so none reaches Scale's background.
var PanelSpace = class PanelSpace {
    constructor(monitor, topPanel) {
        this._panel = topPanel.panel;
        // A panel removed while Scale is open (panel deleted, monitor change): its actor is
        // disposed, so nothing is called on it afterwards.
        this._panelDestroyId = this._panel.actor.connect('destroy', () => this._dropPanel());
        this._menus = null;
        this._trayClicks = null;
        this._isPanelEnabled = false;
        this.actor = new St.Widget({ reactive: true, x: monitor.x, y: monitor.y, width: monitor.width });
        this.actor.set_height(topPanel.box.y + topPanel.box.height - monitor.y);
        UiHelpers.swallowClicks(this.actor);

        UiHelpers.destroyOnFailure(this, () => this._show());
    }

    _show() {
        Main.overview._group.insert_child_below(this.actor, Main.overview._coverPane);
        this._menus = new PanelMenus.PanelMenus(this._panel.actor);
        this._trayClicks = new TrayClicks.TrayClicks(this._panel.actor);
        this._isPanelEnabled = true;
        this._panel.enable();
        shownSpace = this;
    }

    getHeight() {
        return UiHelpers.getNaturalHeight(this.actor);
    }

    findOpenMenu() {
        return this._menus ? this._menus.findOpenMenu() : null;
    }

    contains(actor) {
        return Boolean(actor) && this._panel !== null && this._panel.actor.contains(actor);
    }

    _dropPanel() {
        if (this._panel === null)
            return;
        this._panel.actor.disconnect(this._panelDestroyId);
        this._panel = null;
        this._isPanelEnabled = false;
    }

    // Scale has closed, or the extension stops. While Scale still hides the panels (a
    // failure while opening, disable() with Scale open), the panel is hidden again as
    // Scale's disablePanels() left it; once Scale closes, its enablePanels() has already
    // given it back.
    release() {
        this.destroy();
    }

    destroy() {
        if (shownSpace === this)
            shownSpace = null;
        if (this._isPanelEnabled && isScaleHidingPanels(Main.overview))
            this._panel.disable();
        this._dropPanel();
        if (this._menus) {
            this._menus.destroy();
            this._menus = null;
        }
        if (this._trayClicks) {
            this._trayClicks.destroy();
            this._trayClicks = null;
        }
        if (this.actor) {
            this.actor.destroy();
            this.actor = null;
        }
    }
};

// Fallback without a top panel on the primary monitor: the panel clock, copied live and
// centred in a band at the top. The copy takes no input; the band is reactive and swallows
// the clicks.
var ClockBand = class ClockBand {
    constructor(monitor, clockActor) {
        this._copy = new Clutter.Clone({ source: clockActor, x_align: Clutter.ActorAlign.CENTER });
        this.actor = new St.Bin({ style_class: CLOCK_BAND_STYLE_CLASS, reactive: true, child: this._copy });
        UiHelpers.swallowClicks(this.actor);
        this.actor.set_position(monitor.x, monitor.y);
        this.actor.set_width(monitor.width);

        UiHelpers.destroyOnFailure(this, () => this._show());
    }

    _show() {
        Main.overview._group.insert_child_below(this.actor, Main.overview._coverPane);
    }

    getHeight() {
        return UiHelpers.getNaturalHeight(this.actor);
    }

    release() {
        this.destroy();
    }

    destroy() {
        this.actor.destroy();
    }
};
