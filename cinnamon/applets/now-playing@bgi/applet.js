const St = imports.gi.St;
const Applet = imports.ui.applet;
const PopupMenu = imports.ui.popupMenu;
const CentreBalance = require('./centreBalance');
const Constants = require('./constants');
const MediaControls = require('./mediaControls');
const MediaModel = require('./mediaModel');
const MediaWindows = require('./mediaWindows');
const PanelView = require('./panelView');
const PlayerChoice = require('./playerChoice');
const PlayerRow = require('./playerRow');

class NowPlayingMedia extends MediaControls.MediaControls {
    desktopEntry(busName) {
        const info = this._players.focusInfo(busName);
        return info ? info.desktopEntry : null;
    }
}

// The current track on the panel, for one media player at a time (PlayerChoice), and a menu
// with every player. Hidden while no player is open. In the panel's centre zone the date
// keeps the middle (CentreBalance).
class NowPlayingApplet extends Applet.Applet {
    constructor(metadata, orientation, panelHeight, instanceId) {
        super(orientation, panelHeight, instanceId);
        this.actor.add_style_class_name('now-playing');
        this._balance = null;
        this._block = null;
        this._choice = new PlayerChoice.PlayerChoice();
        this._view = new PanelView.PanelView(this.actor,
            method => this._media.call(this._block.busName, method), () => this._toggleMenu());

        this.menuManager = new PopupMenu.PopupMenuManager(this);
        this.menu = new Applet.AppletPopupMenu(this, orientation);
        this.menuManager.addMenu(this.menu);
        this._rows = new Map();
        this._rowsBox = new St.BoxLayout({ vertical: true, style_class: 'now-playing-menu' });
        this.menu.addActor(this._rowsBox);
        this.menu.connect('open-state-changed', (menu, open) => {
            if (open)
                this._media.menuOpened();
        });

        this.set_applet_enabled(false);
        this._media = new NowPlayingMedia(blocks => this._show(blocks), MediaWindows.CINNAMON_WINDOWS);
    }

    on_applet_added_to_panel() {
        if (this.locationLabel === Constants.CENTRE_ZONE)
            this._balance = new CentreBalance.CentreBalance(this.actor.get_parent(), this.actor);
        this._syncBalance();
    }

    on_applet_clicked() {
        this._toggleMenu();
    }

    on_applet_removed_from_panel() {
        this._media.destroy();
        this.menu.destroy();
        if (this._balance)
            this._balance.destroy();
        this._balance = null;
    }

    _toggleMenu() {
        this._applet_tooltip.hide();
        this.menu.toggle();
    }

    _show(blocks) {
        const accent = this._view.accent;
        this._block = this._choice.choose(blocks);
        if (this._block) {
            this._view.update(this._block, this._media.desktopEntry(this._block.busName));
            this.set_applet_tooltip(PanelView.fullText(this._block));
        } else {
            this.menu.close(false);
        }
        this._showRows(blocks, accent);
        this.set_applet_enabled(this._block !== null);
        this._syncBalance();
    }

    _showRows(blocks, accent) {
        const busNames = new Map([...this._rows].map(([busName, row]) => [row.actor, busName]));
        const onScreen = this._rowsBox.get_children().map(actor => busNames.get(actor));
        MediaModel.syncBlockViews(this._rows, onScreen, blocks, {
            create: busName => new PlayerRow.PlayerRow(method => this._media.call(busName, method),
                () => this._focus(busName), name => this._media.desktopEntry(name)),
            insert: (row, index) => this._rowsBox.insert_child_at_index(row.actor, index),
            move: (row, index) => this._rowsBox.set_child_at_index(row.actor, index),
        }, accent);
    }

    // The click's time is read during the click: the window is found later.
    _focus(busName) {
        const time = global.get_current_time();
        this.menu.close(false);
        this._media.focus(busName, time);
    }

    _syncBalance() {
        if (this._balance)
            this._balance.sync();
    }
}

function main(metadata, orientation, panelHeight, instanceId) {
    return new NowPlayingApplet(metadata, orientation, panelHeight, instanceId);
}
