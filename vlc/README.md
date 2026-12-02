# VLC

`~/.config/vlc` is a link to this folder, so VLC reads and writes `vlcrc` here. A setting
changed in VLC and saved (Tools > Preferences > Save) shows up as `modified: vlc/vlcrc` in
`git status`: commit it to keep it. Checked on VLC 3.0.24.

Only `vlcrc` is versioned. `vlc-qt-interface.conf` stays in this folder but is ignored by
git: it holds the recent files and the last opened path. The toolbars in it are the default
ones.

## What is set

`vlcrc` is VLC's full settings file. A line without a leading `#` is a value that differs
from the default or was saved explicitly:

```bash
grep -v '^#\|^$\|^\[' vlc/vlcrc
```

Keyboard shortcuts:

| Action | Key | VLC default |
|---|---|---|
| Very short jump, 3 s | `Right` / `Left` | `Shift+Right` / `Shift+Left` |
| Short jump, 10 s | `Ctrl+Right` / `Ctrl+Left` | `Alt+Right` / `Alt+Left` |
| Medium jump, 60 s | `Alt+Right` / `Alt+Left` | `Ctrl+Right` / `Ctrl+Left` |
| Navigate right / left (DVD menus) | none | `Right` / `Left` |
| Toggle subtitles | `c` | `Shift+v` |
| Crop | none | `c` |

Showing or hiding the playlist stays on `Ctrl+L`: it is a fixed menu shortcut of VLC's
interface, not a setting in `vlcrc`.

Interface: dark palette, DejaVu Sans subtitle font, audio and subtitle language `En`,
playlist shown as a tree, track change notification always shown, no privacy prompt.

## Install

Close VLC first: it rewrites its settings when it exits.

```bash
if [ ! -L ~/.config/vlc ]; then
    if [ -e ~/.config/vlc ]; then
        mv ~/.config/vlc ~/.config/vlc.$(date +%Y%m%d-%H%M%S).bak
    fi
    ln -s ~/Repos/dotfiles/vlc ~/.config/vlc
fi
```

Safe to run twice: it does nothing when `~/.config/vlc` is already a link. The old folder is
kept as `~/.config/vlc.<timestamp>.bak`, with its `vlc-qt-interface.conf` (recent files,
last opened path, toolbars). To keep those, copy that file into this folder before starting
VLC:

```bash
cp ~/.config/vlc.<timestamp>.bak/vlc-qt-interface.conf ~/Repos/dotfiles/vlc/
```

Check: `readlink ~/.config/vlc` prints the path of this folder, and in VLC the `Right` key
jumps 3 seconds.

## Undo

Close VLC, then:

```bash
ls -d ~/.config/vlc.*.bak                         # find the backup's timestamp
rm ~/.config/vlc                                  # removes the link only
mv ~/.config/vlc.<timestamp>.bak ~/.config/vlc    # or let VLC recreate a default folder
```

The restored folder holds the settings as they were before the install. Settings changed
while the link was in place stay in this repo's `vlcrc`: copy it over to keep them.

## Limits

- The link points into this checkout. On a branch without `vlc/`, VLC starts with its
  default settings and writes a new, unversioned `vlcrc`.
- Link the folder, not the file: VLC saves `vlcrc` by replacing it, which turns a link on the
  file into a regular file.
- A shortcut is kept only after the key dialog is confirmed and "Save" is clicked. Shortcut
  changes apply after VLC restarts.
- `skins2-last` holds an absolute path under the home folder. The skins interface is not in
  use; the line is what VLC saved.
