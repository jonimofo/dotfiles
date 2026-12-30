// Logic tests of the now-playing@bgi applet modules, run by cinnamon-now-playing-test.sh, on
// a fake St and fabricated players.
// Usage: gjs cinnamon-now-playing-test.js <applet folder> <quick-settings applet folder>
const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;
const ByteArray = imports.byteArray;

const [appletDir, quickSettingsDir] = ARGV;
let failures = 0;

class FakeWidget {
    constructor(properties) {
        Object.assign(this, { visible: true, destroyed: false }, properties);
    }

    destroy() {
        this.destroyed = true;
    }
}
const fakeImports = { gi: { GLib, Gio, St: { Widget: FakeWidget } } };

// Cinnamon's require(), for the modules of @dir: every top-level declaration is exported.
function loader(dir) {
    const modules = {};
    const load = name => {
        const file = `${name.replace('./', '')}.js`;
        if (!modules[file]) {
            const source = ByteArray.toString(GLib.file_get_contents(`${dir}/${file}`)[1]);
            const names = [...source.matchAll(/^(?:function|const|let|var|class) ([A-Za-z0-9_]+)/gm)].map(m => m[1]);
            modules[file] = new Function('require', 'imports', `${source}\nreturn { ${names.join(', ')} };`)(load, fakeImports);
        }
        return modules[file];
    };
    return load;
}

function checkEqual(label, actual, expected) {
    const same = JSON.stringify(actual) === JSON.stringify(expected);
    print(`${same ? 'PASS' : 'FAIL'} ${label}: ${JSON.stringify(actual)}${same ? '' : `, expected ${JSON.stringify(expected)}`}`);
    if (!same)
        failures++;
}

const load = loader(appletDir);
const Constants = load('./constants');
const MediaModel = load('./mediaModel');
const PlayerChoice = load('./playerChoice');
const CentreBalance = load('./centreBalance');

function block(busName, playing, title = 'Track') {
    return { busName, playing, text: { title } };
}

function testPlayerChoice() {
    let time = 0;
    const choice = new PlayerChoice.PlayerChoice(() => time);
    const shown = (...blocks) => {
        const chosen = choice.choose(blocks);
        return chosen && chosen.busName;
    };
    checkEqual('no player shows nothing', shown(), null);
    checkEqual('nothing played yet: the first player with a title', shown(block('a', false, ''), block('b', false)), 'b');
    checkEqual('nothing played yet, no title: the first player', shown(block('a', false, ''), block('b', false, '')), 'a');
    checkEqual('the playing player', shown(block('a', true), block('b', false)), 'a');
    checkEqual('the last one to start wins', shown(block('a', true), block('b', true)), 'b');
    checkEqual('a player that keeps playing keeps the panel', shown(block('a', true), block('b', true)), 'b');
    checkEqual('it pauses: the other playing one', shown(block('a', true), block('b', false)), 'a');
    checkEqual('all paused: the last one that started', shown(block('a', false), block('b', false)), 'b');
    time += Constants.TRACK_CHANGE_PAUSE_MS;
    checkEqual('it starts again', shown(block('a', true), block('b', false)), 'a');
    checkEqual('it closes: the other one', shown(block('b', false)), 'b');
    checkEqual('the last one closes', shown(), null);
    checkEqual('a player that comes back paused is not remembered', shown(block('a', false), block('c', false)), 'a');
}

function testTrackChange() {
    let time = 0;
    const choice = new PlayerChoice.PlayerChoice(() => time);
    const shown = (...blocks) => choice.choose(blocks).busName;
    shown(block('a', true), block('b', false));
    checkEqual('b starts last', shown(block('a', true), block('b', true)), 'b');
    shown(block('a', false), block('b', true));
    time += Constants.TRACK_CHANGE_PAUSE_MS - 1;
    checkEqual('a changes track: b keeps the panel', shown(block('a', true), block('b', true)), 'b');
    shown(block('a', true), block('b', false));
    time += 1;
    checkEqual('b changes track: b comes back', shown(block('a', true), block('b', true)), 'b');
    shown(block('a', false), block('b', true));
    time += Constants.TRACK_CHANGE_PAUSE_MS;
    checkEqual('a starts again after a real pause: a', shown(block('a', true), block('b', true)), 'a');
}

function testTexts() {
    const text = MediaModel.blockText({ 'xesam:title': 'Song', 'xesam:artist': ['One', 'Two'] }, 'VLC media player');
    checkEqual('artist without a trailing separator, player name whole', text,
        { title: 'Song', artist: 'One, Two', player: 'VLC media player' });
}

function runPendingIdles() {
    const context = GLib.MainContext.default();
    while (context.pending())
        context.iteration(false);
}

function testCentreBalance() {
    const children = ['date', 'applet'];
    const zone = { insert_child_at_index: (child, index) => children.splice(index, 0, child) };
    const actor = {
        visible: true, width: 200, handlers: new Map(),
        get_preferred_width() {
            return [0, this.width];
        },
        connect(signal, handler) {
            this.handlers.set(signal, handler);
            return signal;
        },
        disconnect(id) {
            this.handlers.delete(id);
        },
    };
    const balance = new CentreBalance.CentreBalance(zone, actor);
    const spacer = children[0];
    checkEqual('the empty actor stands before the date', children.slice(1), ['date', 'applet']);
    balance.sync();
    checkEqual('as wide as the applet', spacer.natural_width, 200);
    actor.width = 254;
    actor.handlers.get('queue-relayout')();
    runPendingIdles();
    checkEqual('a later size change (styles, theme) is followed', spacer.natural_width, 254);
    checkEqual('it can shrink when the panel is full', spacer.min_width, 0);
    actor.visible = false;
    balance.sync();
    checkEqual('hidden with the applet', spacer.visible, false);
    actor.handlers.get('queue-relayout')();
    balance.destroy();
    runPendingIdles();
    checkEqual('destroy releases everything', [spacer.destroyed, actor.handlers.size], [true, 0]);
}

// The copied modules read these names from each applet's own constants.js: the values must
// agree, except the ones that differ on purpose.
function testSharedConstants() {
    const differ = ['LOG_PREFIX', 'MEDIA_MAX_PLAYERS', 'MEDIA_TITLE_MAX', 'MEDIA_ARTIST_MAX', 'MEDIA_PLAYER_NAME_MAX',
        'MEDIA_PLAYER_SEPARATOR'];
    const quickSettings = loader(quickSettingsDir)('./constants');
    const shared = Object.keys(Constants).filter(name => name in quickSettings && !differ.includes(name));
    const changed = shared.filter(name => JSON.stringify(Constants[name]) !== JSON.stringify(quickSettings[name]));
    checkEqual('constants shared with quick-settings@bgi that differ', changed, []);
    checkEqual('some constants are shared', shared.length > 0, true);
}

testPlayerChoice();
testTrackChange();
testTexts();
testCentreBalance();
testSharedConstants();

if (failures > 0) {
    printerr(`${failures} check(s) failed`);
    imports.system.exit(1);
}
print('All checks passed.');
