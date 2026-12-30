const Clutter = imports.gi.Clutter;
const St = imports.gi.St;
const Constants = require('./constants');
const MediaButtons = require('./mediaButtons');
const PlayerParts = require('./playerParts');

// One player in the menu: the playing bar, its application's icon, the title in bold over
// "artist · player", and its buttons. The texts are one button: @onFocus() runs on its click.
// MediaModel.syncBlockViews() drives it. @iconOf(busName): the player's desktop entry.
class PlayerRow {
    constructor(onButton, onFocus, iconOf) {
        this._iconOf = iconOf;
        this._accent = null;
        this.actor = new St.BoxLayout({ style_class: 'now-playing-row' });
        this._bar = new St.Widget({ style_class: 'now-playing-bar' });
        this.actor.add_child(this._bar);

        const content = new St.BoxLayout({ style_class: 'now-playing-row-content' });
        this._icon = PlayerParts.appIcon('now-playing-row-app-icon');
        content.add_child(this._icon);
        const lines = new St.BoxLayout({ vertical: true, y_align: Clutter.ActorAlign.CENTER });
        this._title = PlayerParts.plainLabel('now-playing-title');
        this._detail = PlayerParts.plainLabel(null);
        lines.add_child(this._title);
        lines.add_child(this._detail);
        content.add_child(lines);
        this._text = new St.Button({
            child: content, style_class: 'now-playing-text now-playing-row-text',
            x_expand: true, x_align: St.Align.START, can_focus: true,
        });
        this._text.connect('clicked', () => onFocus());
        this.actor.add_child(this._text);
        this._buttons = new MediaButtons.MediaButtons(this.actor, onButton);
    }

    setAccent(accent) {
        this._accent = accent;
    }

    // The rows are told apart by their icons: no tint.
    setTinted() {
    }

    update(block) {
        PlayerParts.setBar(this._bar, block.playing, this._accent);
        PlayerParts.setAppIcon(this._icon, this._iconOf(block.busName));
        this._title.text = block.text.title || block.name;
        const detail = [block.text.artist, block.text.title ? block.name : ''].filter(text => text);
        this._detail.text = detail.join(Constants.TEXT_SEPARATOR);
        this._detail.visible = detail.length > 0;
        this._text.accessible_name = `${Constants.MEDIA_FOCUS_LABEL} ${block.name}`;
        this._buttons.update(block.buttons);
    }

    destroy() {
        this.actor.destroy();
    }
}
