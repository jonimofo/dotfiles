// Which player the panel shows, among the blocks of MediaModel.visibleBlocks(): the one that
// started to play last among the playing ones, else the one that played last, else the first
// with a title, else the first. A player that keeps playing keeps its place, so a change on
// another player never takes the panel from it.
class PlayerChoice {
    constructor() {
        // Bus names of the players seen playing, the last one to start first.
        this._started = [];
        this._playing = new Set();
    }

    // Returns the block to show, or null without any player.
    choose(blocks) {
        const playing = blocks.filter(block => block.playing).map(block => block.busName);
        const present = new Set(blocks.map(block => block.busName));
        const starting = playing.filter(busName => !this._playing.has(busName));
        this._started = [...starting, ...this._started.filter(busName => present.has(busName) && !starting.includes(busName))];
        this._playing = new Set(playing);

        const shown = this._started.find(busName => this._playing.has(busName)) || this._started[0];
        return blocks.find(block => block.busName === shown)
            || blocks.find(block => block.text.title)
            || blocks[0]
            || null;
    }
}
