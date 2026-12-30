const GLib = imports.gi.GLib;
const Constants = require('./constants');

const MICROSECONDS_PER_MS = 1000;

// Which player the panel shows, among the blocks of MediaModel.visibleBlocks(): the one that
// started to play last among the playing ones, else the one that played last, else the first
// with a title, else the first. A player that keeps playing keeps its place, so a change on
// another player never takes the panel from it. A pause shorter than
// Constants.TRACK_CHANGE_PAUSE_MS is a track change, not a new start.
// @now: the time in ms, or a fake in the tests.
class PlayerChoice {
    constructor(now = () => GLib.get_monotonic_time() / MICROSECONDS_PER_MS) {
        this._now = now;
        // Bus names of the players seen playing, the last one to start first.
        this._started = [];
        this._playing = new Set();
        // Bus name to the time it stopped playing, for the players still open.
        this._stoppedAt = new Map();
    }

    // Returns the block to show, or null without any player.
    choose(blocks) {
        const now = this._now();
        const playing = new Set(blocks.filter(block => block.playing).map(block => block.busName));
        const present = new Set(blocks.map(block => block.busName));
        const starting = [...playing].filter(busName => !this._playing.has(busName) && !this._isTrackChange(busName, now));
        this._started = [...starting, ...this._started.filter(busName => present.has(busName) && !starting.includes(busName))];

        for (const busName of this._playing)
            this._stoppedAt.set(busName, now);
        for (const busName of [...this._stoppedAt.keys()]) {
            if (playing.has(busName) || !present.has(busName))
                this._stoppedAt.delete(busName);
        }
        this._playing = playing;

        const shown = this._started.find(busName => playing.has(busName)) || this._started[0];
        return blocks.find(block => block.busName === shown)
            || blocks.find(block => block.text.title)
            || blocks[0]
            || null;
    }

    _isTrackChange(busName, now) {
        return this._stoppedAt.has(busName) && now - this._stoppedAt.get(busName) < Constants.TRACK_CHANGE_PAUSE_MS;
    }
}
