const St = imports.gi.St;
const Constants = require('./constants');
const UiHelpers = require('./uiHelpers');

// The previous, play or pause, next buttons of one player, added to @parent. A click of a
// button the player offers runs @onButton(method); the others are dimmed.
class MediaButtons {
    constructor(parent, onButton) {
        this._buttons = {};
        for (const key of Constants.MEDIA_BUTTON_ORDER) {
            const icon = UiHelpers.symbolicIcon(null, 'now-playing-icon');
            const button = new St.Button({ child: icon, style_class: 'now-playing-button' });
            const entry = { button, icon, method: null };
            button.connect('clicked', () => {
                if (entry.method)
                    onButton(entry.method);
            });
            this._buttons[key] = entry;
            parent.add_child(button);
        }
    }

    // @states: from MediaModel.buttonStates().
    update(states) {
        for (const key of Constants.MEDIA_BUTTON_ORDER) {
            const state = states[key];
            const entry = this._buttons[key];
            entry.icon.icon_name = state.icon;
            entry.button.accessible_name = state.label;
            entry.method = state.method;
            UiHelpers.setButtonWorking(entry.button, state.working);
        }
    }
}
