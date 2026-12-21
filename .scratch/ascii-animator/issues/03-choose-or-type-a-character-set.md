# 03: Choose or type a Character Set

**What to build:** A visitor switches between four Character Sets or types their own characters, and gets a readable picture whatever they type.

**Blocked by:** 01 (Animate a Still Source)

**Status:** ready-for-agent

**Spec:** `../spec.md`, user stories 28, 29, 30

- [ ] Classic ASCII, block shades, binary and minimal dots can be chosen
- [ ] A custom field accepts any characters and updates the Animation as the visitor types
- [ ] Custom characters are de-duplicated and sorted by measured visual weight
- [ ] While the field holds nothing usable, the last valid Character Set stays active
- [ ] Transparent areas stay blank when the Character Set has no space
- [ ] Tests cover ordering, duplicates, an empty field and a single character
