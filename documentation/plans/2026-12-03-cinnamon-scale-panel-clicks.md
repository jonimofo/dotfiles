Status: VALIDATED

# Cinnamon Scale: open the calendar and Quick Settings menus from the overview

Extension `cinnamon/extensions/scale-wheel-switch@bgi`, applets `cinnamon/applets/calendar@bgi`
and `cinnamon/applets/quick-settings@bgi`, Cinnamon 6.4, X11.
Earlier designs: [`2026-11-19-cinnamon-scale-dock-menu.md`](2026-11-19-cinnamon-scale-dock-menu.md).
Install and usage: [`cinnamon/README.md`](../../cinnamon/README.md).

## Goal

In Scale (Super key), the top panel is a picture that takes no click. The clock and the Quick
Settings applet must open their menu from there, as they do outside Scale.

## Decisions (user, 2026-12-02 and 2026-12-03)

- Where the menu opens: "Menu par-dessus l'overview". Scale stays open behind it.
- Which applets: "Calendrier + Quick Settings". The rest of the panel copy keeps taking no click.
- How it closes: "Comme GNOME".

## Behaviour

```
Scale open, top row = copy of the panel
+--------------------------------------------------------------------+
| [menu] [windows...]          [ Thu 3 Dec 14:05 ]      [ QS icons ] |
+-------------------------------------+---------------+--------------+
                                      | click         | click
                                      v               v
                              calendar menu     Quick Settings menu
                              under the clock   under its icons,
                                                both above Scale
```

| Gesture, with Scale open | Result |
|---|---|
| Click on the clock or on Quick Settings | Its menu opens above Scale, at its usual place |
| Click on the same applet again | The menu closes, Scale stays |
| Click on the other applet while one menu is open | The first closes, the other opens |
| Click outside the menu | The menu closes, Scale stays, the click does nothing else |
| Escape | The menu closes, Scale stays. A second Escape closes Scale |
| Super | The menu closes and Scale closes |
| A menu entry that opens a window or an app | The menu closes and Scale closes |
| A menu entry that changes a setting (toggle, slider, list) | Menu and Scale stay |
| Pointer over the clock or Quick Settings | The applet's own panel hover look, seen through the copy |
| Click anywhere else on the panel copy | Nothing, as today |

Outside Scale nothing changes.

## Design

- `topRow.js`, `PanelCopy`: one reactive hit zone per target applet, placed over the applet's
  stage box inside the click blocker. Target applets are found by uuid with
  `Main.AppletManager.getRunningInstancesForUuid`, as `findPanelClockActors` already does. The
  uuid list is one constant. A click (`UiHelpers.connectClick`, left button) calls the applet's
  own `on_applet_clicked`, so the applet keeps its own logic.
- The applets' menus belong to the applets' own `PopupMenuManager`, which takes a modal grab on
  top of Scale's, as `dockMenu.js` relies on.
- Hover: the zone sets and removes the `hover` pseudo class on the real applet actor, the
  `Clutter.Clone` shows it.
- Escape: closing the menu on the press must not let the release close Scale. The guard in
  `dockMenu.js` (`_connectEscapeGuard`) is extracted into a shared helper and used by both.
- Super: `superKey.js` only acts when Scale is the only modal. With one of the two applet menus
  open above Scale, Super closes that menu, then Scale.
- Window-opening entries of the two applets close Scale when it is open. The applets do not
  import the extension: they test `Main.overview.visible` and call `Main.overview.hide()`
  through one small helper per applet.

## To prove on the live desktop (user, no synthetic keys)

1. The menu is placed under its applet while the real panel is faded out by Scale.
2. Super with a menu open closes both.
3. Escape closes only the menu, the second Escape closes Scale.
4. The hover look shows through the copy.

## Out of scope

Other applets of the panel, the `ClockBand` fallback, right click menus of the applets.
