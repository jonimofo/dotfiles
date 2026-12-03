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

## Follow-up, 2026-12-03: every block of the panel takes clicks

User, after the live checks of the first round passed ("ok"): "je veux pouvoir cliquer sur
tous les éléments (tous les blocs), pas que sur certains". The panel also holds
`menu@cinnamon.org`, `grouped-window-list@cinnamon.org` and `xapp-status@cinnamon.org`.

### Behaviour

In Scale the top panel behaves as outside Scale, for every applet: left, middle and right
click, hover look, tooltips, window list previews, tray icons. The table above still holds
for every panel menu, with two changes:

| Gesture, with Scale open | Result |
|---|---|
| Click on another applet while a menu is open | As on the panel outside Scale: the first click closes the open menu |
| Click on a window of the window list | Scale closes on that window |
| An app started from the Menu applet | The menu closes and Scale closes |

### Design

- The real top panel of the primary monitor stays shown and active while Scale is open,
  above Scale, instead of a copy with hit zones. Per-applet zones cannot cover the window
  list and the tray: their buttons are child actors with their own press, release and hover
  handlers. `2026-11-17-cinnamon-scale-clock.md` dropped this option because the whole panel
  would take clicks; that is now the goal.
- The zones (`appletZones.js`) and the uuid list go. What stays: the shared Escape guard,
  Super closing a panel menu with Scale, the applets' `overviewExit.js`.
- Super and Escape apply to any menu of that panel, not to two uuids.
- The other panels (other monitors, bottom) stay hidden by Scale as today. The `ClockBand`
  fallback is unchanged.
- No flicker of the top row when Scale opens or closes, as today.

### To prove on the live desktop (user)

1. Each of the five applets takes its clicks in Scale; the separator does nothing.
2. Super and Escape with the Menu applet's menu open.
3. No flicker of the panel when Scale opens and closes.
4. Outside Scale the panel is as before, after several openings.

### How it is built

- No Cinnamon method is patched. Scale calls `disablePanels()` and emits `showing` in the
  same call (`overview.js`), before any frame. The `showing` handler (`topRow.js`,
  `PanelSpace`) calls the kept panel's own `Panel.enable()`: its ease to 255 replaces the
  fade-out, whose `onComplete` (`actor.hide()`) never runs. Scale's `enablePanels()` at
  closing finds the panel as it finds every other one, so after Scale its state
  (`_disabled`, opacity, visibility) is the stock one. When the extension stops or fails
  while Scale still hides the panels, `Panel.disable()` hides it again as Scale left it.
- The panel copy (`PanelCopy`) and its wait for the panel's fade-in go: the panel never
  fades. A click blocker as high as the panel stays in Scale's group under it: it keeps the
  space Scale reserves at the top and swallows clicks that miss the panel.
- A menu of that panel is one of `global.menuStack` (every open `PopupMenu`) whose
  `getPanel()` is the kept panel's actor, as Cinnamon's own `Panel._panelHasOpenMenus()`
  tells. The dock menu, dialogs and other panels' menus are not. Super closes such a menu
  and Scale only when it is the one grab above Scale (`Main.modalCount` 2).
- Escape: the shared guard stays armed on the stage while Scale is open (`keepArmed`),
  since any applet may open a menu.
- Menu applet (`panelMenus.js`): when its menu closes during a release on one of its
  entries, or during Return, keypad Enter or space, Scale closes. A click outside, on the
  applet, or Escape closes only the menu. Its context menu entries count as entries too.
- The wheel over the kept panel goes to the panel (volume, window list), not to the
  workspace switch.

### Window list and tray under Scale (from Cinnamon 6.4's sources)

- Click on a window button: `Main.activateWindow`, which closes Scale. On the focused
  window's button: `minimize()`, Scale stays (as outside Scale).
- Hover previews: a `PopupMenu` added to `Main.uiGroup`, above Scale; a click on a
  preview activates its window, Scale closes.
- Right click menu: its own `PopupMenuManager` grab; Super and Escape as for any panel
  menu. Its entries (close, move to a workspace) keep Scale open.
- Tray (`xapp-status`): the click goes to the app over D-Bus; the app draws its own menu
  or window. Scale holds the pointer and keyboard grab meanwhile, so that menu cannot take
  its own grab: confirmed live, the right click did nothing (round three below).

## Follow-up, 2026-12-03: tray icons take every click

User, after the live checks of round two: "ok mais ce bloc n'autorise pas le right click",
pointing at the tray (`xapp-status@cinnamon.org`).

### Cause (Cinnamon 6.4's sources)

- `xapp-status@cinnamon.org/applet.js:333-355`: `onButtonPressEvent` and
  `onButtonReleaseEvent` send the click over D-Bus (`proxy.call_button_press`,
  `call_button_release`) at `getEventPositionInfo(actor)`; the app draws its own menu.
  Ctrl+right click is left to the panel (`EVENT_PROPAGATE`).
- `overview.js:234` `pushModal` holds Scale's grab while it is open; the menu of another
  process cannot take its grab, so it does not show or take input.
- The grab goes in `_hideDone` (`overview.js:443`): `hidden` is emitted (`:465`), then
  `_syncInputMode()` (`:470`) calls `popModal` (`:386`/`:392`). Until the animation ends,
  `_syncInputMode` does nothing (`animationInProgress`).

### Behaviour

| Gesture on a tray icon, with Scale open | Result |
|---|---|
| Left, middle or right click | Scale closes, then the app gets the click: its menu or window opens on the desktop |
| Ctrl+right click | The applet's own context menu above Scale, as outside Scale |
| Wheel | Unchanged, goes to the app |
| Click with a menu of the panel open | As before: the click only closes that menu |

Outside Scale nothing changes.

### How it is built

- `trayClicks.js`, `TrayClicks`: a `captured-event` handler on the stage, created with the
  kept panel and removed with it, takes a press on an icon of the kept panel's tray
  applet when Scale is the only grab, and calls `Main.overview.hide()`.
- `PendingClick` holds that click: a release of the same button before delivery is held,
  and the click is sent in the idle after `hidden`, once `popModal` has run, through the
  icon's own `getEventPositionInfo` and `proxy`, press then release. A release still to
  come reaches the icon's own handler, after the press. The time sent is the server's
  time at delivery (`global.display.get_current_time_roundtrip()`): X refuses a grab older
  than Scale's ungrab.
- Nothing is sent when the icon left the applet's `statusIcons` meanwhile or Scale is open
  again; a release still to come is then swallowed, so the app never gets it alone.
  `disable()` drops a pending click.

### To prove on the live desktop (user)

1. Right click on a tray icon in Scale: Scale closes, the app's menu opens and takes clicks.
2. Left click on a tray icon in Scale: the app's window or menu opens.
3. Ctrl+right click: the applet's context menu above Scale.
4. Outside Scale the tray behaves as before.

## Follow-up, 2026-12-03: a tray right click keeping Scale open (not done)

Asked: the app's menu shows above Scale and Scale stays. Studied, left out; round three's
behaviour stays.

- Stacking would work: `main.js` reparents `global.top_window_group` (override-redirect
  windows, app menus) onto the stage above `Main.uiGroup`.
- The grab is the blocker. The app's menu takes an X pointer and keyboard grab, refused
  while Scale holds `global.begin_modal`. Scale would have to call `global.end_modal` and
  set `StageInputMode.NORMAL` itself, leaving `Main.modalCount` and the modal stack at 1,
  then `begin_modal` again once the menu is gone.
- While released, Scale stays drawn with no grab: keys go to the focused window hidden
  under Scale and clicks off the panel go to the windows under it (the overview's group
  is not chrome, so not in the stage's input region). That lasts until the menu takes its
  grab, and for a whole timeout when the app shows no menu (no menu on right click, a
  window instead, D-Bus failure).
- The menu's end can be read (`layout.js` `_windowsRestacked`: a `POPUP_MENU`,
  `DROPDOWN_MENU` or `COMBO` window in `global.top_window_group`), but `begin_modal` can
  fail right after, while the app still holds its grab, and Scale closing meanwhile runs
  `popModal`, a second `end_modal` on a grab already ended. Neither muffin's sources nor
  its GIR are on the machine to check either case.
- A failed regrab leaves Scale shown without its grab on the live desktop, worse than
  Scale closing first.
