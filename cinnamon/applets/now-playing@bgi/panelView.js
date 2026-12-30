const St = imports.gi.St;
const Constants = require('./constants');
const MediaButtons = require('./mediaButtons');
const PlayerParts = require('./playerParts');
const ThemeColors = require('./themeColors');

// What the applet shows on the panel, added to @parent (the applet's actor): the player's
// application icon, the title in bold then the artist, and the buttons. The icon and texts are
// one button: @onText() runs on its click.
class PanelView {
    constructor(parent, onButton, onText) {
        // Never shown: it only carries the theme's slider colours.
        this._colorProbe = new St.Widget({ style_class: Constants.THEME_SLIDER_CLASS, visible: false });
        parent.add_child(this._colorProbe);

        const content = new St.BoxLayout();
        this._icon = PlayerParts.appIcon('now-playing-app-icon');
        this._title = PlayerParts.plainLabel('now-playing-title now-playing-panel-title');
        this._artist = PlayerParts.plainLabel('now-playing-panel-artist');
        content.add_child(this._icon);
        content.add_child(this._title);
        content.add_child(this._artist);
        this._text = new St.Button({ child: content, style_class: 'now-playing-text' });
        this._text.connect('clicked', () => onText());
        parent.add_child(this._text);
        this._buttons = new MediaButtons.MediaButtons(parent, onButton);
    }

    // The theme's accent for the menu's playing bars, or null for the stylesheet's.
    get accent() {
        const colors = ThemeColors.readTileColors(this._colorProbe);
        return colors ? colors.accent : null;
    }

    // @block: one of MediaModel.visibleBlocks(). Without a title the player name shows alone.
    update(block, desktopEntry) {
        PlayerParts.setAppIcon(this._icon, desktopEntry);
        this._title.text = block.text.title || block.name;
        const artist = block.text.title ? block.text.artist : '';
        this._artist.text = artist ? `${Constants.TEXT_SEPARATOR}${artist}` : '';
        this._artist.visible = artist !== '';
        this._text.accessible_name = fullText(block);
        this._buttons.update(block.buttons);
    }
}

// The tooltip: title, artist and player name, whichever exist.
function fullText(block) {
    return [block.text.title, block.text.artist, block.name].filter(text => text).join(Constants.TEXT_SEPARATOR);
}
