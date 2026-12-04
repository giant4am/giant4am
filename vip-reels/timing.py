"""Shared timeline for the final reel: opening clip, then the animation at 1.3x."""
SPEED = 1.3
CLIP_END = 3.9            # use the opening clip up to 3.9 s (before speed-up), after "짠!" + open hands
XFADE_AT, XFADE_LEN = 2.40, 0.20   # output seconds: dissolve to the closed doors
DOOR_OPEN_OUT = 2.60      # output second where the doors start to open
T_OPEN = 3.6              # animation time the doors start opening (index.html)
T_CARDS, SLOT = 10.8, 2.9
IMPACT = [1.02, 1.20, 0.97, 1.05, 1.30, 2.00]
T_OUT = T_CARDS + 6 * SLOT + 2.8 + 4.0
TOTAL = T_OUT + 6.6
REELS_FROM = T_OPEN + (XFADE_AT - DOOR_OPEN_OUT) * SPEED   # animation time at the start of the dissolve


def out(t):
    """animation time -> output time"""
    return DOOR_OPEN_OUT + (t - T_OPEN) / SPEED


OUT_TOTAL = out(TOTAL)
