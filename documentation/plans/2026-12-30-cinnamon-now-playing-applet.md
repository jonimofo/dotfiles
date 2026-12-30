Status: DONE

# Cinnamon Now Playing applet

Applet `cinnamon/applets/now-playing@bgi`, Cinnamon 6.4, X11. Earlier plan:
[`2026-11-17-cinnamon-quick-settings-media.md`](2026-11-17-cinnamon-quick-settings-media.md).

## Goal

The media controls of Quick Settings, directly on the panel next to the date: one click
instead of two.

## Validated look

```
Playing or paused
  [apps]        Wed 30 Dec · 15:45      [VLC] Title · Artist  <<  ||  >>     [tray]
                      ^ exact screen centre

No player open
  [apps]        Wed 30 Dec · 15:45                                           [tray]

Click on the title
  +--------------------------------------------------+
  |   [Firefox] Title                                |
  |             Artist · Mozilla firefox  <<  >  >>  |
  | | [VLC]     Title                                |
  |             VLC media player          <<  ||  >> |
  +--------------------------------------------------+
```

## Decisions

- Title and three buttons on the panel, not buttons alone.
- The date never moves: an empty actor as wide as the applet balances the centre zone.
- The application's icon tells the player. Its name is in the tooltip and the menu.
- Title and artist share one limit of 160 px: 180 px plus 90 px was too long on screen.
- A click on the title opens a menu of every player. Opening the player's window at once was
  tried live and dropped.
- No accent bar on the panel: tried while playing only, then always, then replaced by a wider
  gap. The bar stays in the menu, on the players that play.
- The Quick Settings media block stays in the code, hidden by its own checkbox.
- The media modules are copied, not shared: Cinnamon's `require()` cannot leave an applet's
  folder. A test keeps the copies identical.
