# DesignBookmark motion reference

Source: https://designbookmark.com/motion (reviewed 22 November 2026).

Adapted the gallery's Sidebar collapse, Fan cards and Expand card ideas to Lella's existing shell. These are original implementations informed by the pattern names; no gallery assets or code were copied, and timings are Lella's own design tokens.

- Sidebar opens with a 12px reveal over 220ms; initial/restored state and collapse remain immediate.
- Document collections fade in once. Desktop pointer hover straightens and lifts the card 8px over 160ms; mobile keeps native horizontal scrolling and upright cards.
- Browser expansion/return uses a 160ms opacity transition. The local viewer stays mounted so session state and input coordinates remain stable.
- Keyboard use, reduced-motion preference and active input cancel or skip entrances. Mouse/pen movement restores hover feedback after keyboard use.
- No delays before takeover, scrolling or handback; no animated layout dimensions, filters or page screenshots.

See DESIGN.md for tokens and docs/verification/designbookmark-motion-2026-11-22.md for evidence and limitations.
