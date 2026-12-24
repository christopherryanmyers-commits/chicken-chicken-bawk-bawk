"""Cuts art/raw sheets into game-ready webp files in public/art. Run: python tools/build_assets.py"""
import os, sys
import numpy as np, cv2
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, CUT, OUT = (os.path.join(ROOT, *p) for p in (('art', 'raw', 'v1'), ('art', 'cut'), ('public', 'art')))
os.makedirs(OUT, exist_ok=True)

def trim(im, pad=3, thr=24):
    a = np.array(im)[..., 3]; ys, xs = np.where(a > thr)
    return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad), min(im.height, ys.max() + pad)))
def clean(im):
    """Keep the main blob, dropping stray smudges left by the cutout."""
    a = np.array(im); m = (a[..., 3] > 60).astype('uint8')
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((5, 5))))
    k = 1 + int(np.argmax(st[1:, 4])); keep = cv2.dilate((lab == k).astype('uint8'), np.ones((5, 5)))
    a[..., 3] = np.where(keep > 0, a[..., 3], 0); return Image.fromarray(a)
def save(im, name, h=None, w=None, q=86):
    im = trim(im)
    s = min((h or 1e9) / im.height, (w or 1e9) / im.width, 1)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6); return im.size
def outline(im, px=5, color=(58, 34, 48), alpha=150):
    """Soft dark rim so pale pieces stay readable on snow."""
    a = np.pad(np.array(im), ((14, 14), (14, 14), (0, 0))); m = a[..., 3]
    rim = cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (px * 2 + 1, px * 2 + 1))), (0, 0), 1.6)
    base = np.zeros_like(a); base[..., :3] = color; base[..., 3] = (rim.astype('f4') * alpha / 255).astype('uint8')
    return Image.alpha_composite(Image.fromarray(base), Image.fromarray(a))
def sheet(file, cols, rows, names, size, dil=13, rim=0):
    """Assign every painted blob to the grid square its centre falls in."""
    im = Image.open(os.path.join(RAW, file)).convert('RGBA'); a = np.array(im)
    m = cv2.dilate((a[..., 3] > 30).astype('uint8'), np.ones((dil, dil)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    cells = {}
    for i in range(1, n):
        if st[i, 4] < 900: continue
        cells.setdefault((int(cen[i][1] * rows / im.height), int(cen[i][0] * cols / im.width)), []).append(i)
    for idx, name in enumerate(names):
        if not name: continue
        ids = cells[(idx // cols, idx % cols)]
        b = a.copy(); b[..., 3] = np.where(np.isin(lab, ids), b[..., 3], 0)
        o = Image.fromarray(b)
        if rim: o = outline(trim(o), rim)
        print(name, len(ids), save(o, name, h=size, w=size))

sheet('tiles.webp', 3, 2, ['t0', 't1', 't2', 't3', 't4', 't5'], 170, rim=16)
sheet('power.webp', 3, 2, ['p_rocket', 'p_bomb', 'p_rainbow', 'p_flyer', 'b_crate', 'b_cage'], 190, rim=12)
sheet('icons.webp', 4, 3, ['i_coin', 'i_star', 'i_heart', 'i_gold', 'i_gift', 'i_book', 'i_letter', 'i_tasks', 'i_spatula', 'i_ball', 'i_mitt', 'i_whistle'], 200)
sheet('props.webp', 3, 2, ['d_drift', None, None, 'i_pie', 'i_scrap', 'i_nest'], 420)
sheet('buildings.webp', 2, 2, ['coop1', 'barn1', 'cook1', 'market1'], 760)
sheet('broken.webp', 2, 2, ['coop0', 'barn0', 'cook0', 'market0'], 760)
sheet('decor.webp', 3, 3, ['snow_a', 'snow_b', 'snow_c', 'tree_a', 'tree_b', 'tree_c', 'arch_a', None, 'arch_c'], 420)
sheet('gate.webp', 2, 2, ['d_rail0', 'd_rail1', 'd_gate1', 'd_gate0'], 560)
sheet('shop.webp', 4, 2, ['s_bench', 's_lantern', 's_cart', 's_swing', 's_fire', 's_hay', 's_statue', 's_sign'], 420)
sheet('shophens.webp', 2, 2, ['hen12', 'hen13', 'hen14', 'hen15'], 290)
print('arch_b', save(Image.open(os.path.join(RAW, 'arch.webp')).convert('RGBA'), 'arch_b', h=420, w=420))
im = Image.open(os.path.join(RAW, 'farm2.webp')).convert('RGB'); im.resize((2400, round(im.height * 2400 / im.width)), Image.LANCZOS).save(os.path.join(OUT, 'bg_farm.webp'), quality=84, method=6)
for n, w in dict(barn=1900, loft=2400, title=1900, night=1700, kitchen=1700).items():
    im = Image.open(os.path.join(RAW, n + '.webp')).convert('RGB'); im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(os.path.join(OUT, f'bg_{n}.webp'), quality=84, method=6)
chars = 'ryan_0 ryan_2 ryan_3 ryan_4 ryancow_0 ryancow_1 ryancow_2 ryancow_3 ryancow_4 vanessa_0 vanessa_1 vanessa_2 vanessa_3 vanessa_4 vanchick_2 vanchick_4 lana_0 lana_1 lana_2 lana_3 lana_4 lana_5 lanaout_0 lanaout_1 lanaout_2 lanaout_5 ace_0 ace_1 ace_2 ace_3 ace_5 sam_0 sam_3 sam_4 sam_5 piper_0 piper_1 piper_2 piper_4 piper_5'.split()
for c in chars: save(clean(Image.open(os.path.join(CUT, c + '.png')).convert('RGBA')), c, h=640, w=640)
for i in range(12): save(clean(Image.open(os.path.join(CUT, f'chickens_{i}.png')).convert('RGBA')), f'hen{i}', h=260, w=300)
print(sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB total')

# ---------- Chapter 2 ----------
sheet('bld.webp', 2, 2, ['cafe1', 'goats1', 'mill1', 'stage1'], 760)
sheet('broken2.webp', 2, 2, ['cafe0', 'goats0', 'mill0', 'stage0'], 760)
sheet('town.webp', 3, 2, ['v_mayor', 'v_granny', 'v_officer', 'v_chef', 'v_peeps', 'v_rosie'], 300)
sheet('food.webp', 4, 3, ['f_milk', 'f_flour', 'f_cheese', 'f_cocoa', 'f_mac', 'f_cornbread', 'f_crumble', 'f_cake', 'f_pancakes', 'f_scramble', 'f_pot', 'f_ticket'], 220)
sheet('food2.webp', 3, 2, ['f_empanadas', 'f_crablegs', 'f_crab', 'f_lemon', 'f_butter', 'f_crate'], 220)
sheet('decor2.webp', 4, 2, ['s_sled', 's_doghouse', 's_fort', 's_feeder', 's_scope', 'k_cocoa_a', 'k_cocoa_b', 'k_cocoa_c'], 420)
sheet('goat.webp', 3, 2, ['goat0', 'goat1', 'piper_dig', 'piper_peek', 'piper_party', 'm_hole'], 420)
sheet('party.webp', 4, 2, ['q_hat', 'q_horn', 'q_disco', 'q_rocket', 'q_popper', 'q_balloons', 'q_sparkler', 'q_invites'], 240)
sheet('vout.webp', 3, 2, ['vapron_0', 'vsparkle_0', 'vpjs_0', None, None, 'vpjs_1'], 640)
sheet('lout.webp', 3, 2, ['lapron_0', 'lsparkle_0', 'lpjs_0', 'lapron_1', 'lsparkle_1', 'lpjs_1'], 640)
sheet('rout.webp', 2, 2, ['rbow_0', 'rcook_0', 'rbow_1', 'rcook_1'], 640)
im = Image.open(os.path.join(RAW, 'nye.webp')).convert('RGB'); im.resize((1700, round(im.height * 1700 / im.width)), Image.LANCZOS).save(os.path.join(OUT, 'bg_nye.webp'), quality=84, method=6)

# ---------- Characters that walk and do things ----------
# Every picture cut from one sheet keeps the same scale, so nobody grows or shrinks between poses.
# src/data/poses.json: picture -> [where the feet are, 0 left to 1 right; 1 if drawn facing left; height on the 900-wide farm sketch]
import json
POSES = {}
def feet(im):
    a = np.array(im)[..., 3] > 60; low = a[int(a.shape[0] * .88):]; xs = np.where(low.any(axis=0))[0]; return round(float((xs.min() + xs.max()) / 2 / a.shape[1]), 3)
def poses(file, cols, rows, names, anchor, tall, px, scale={}, left=0):
    """anchor: the picture whose height is `tall` sketch units and `px` pixels; the rest follow."""
    im = Image.open(os.path.join(RAW, file)).convert('RGBA'); a = np.array(im); lab_n, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate((a[..., 3] > 30).astype('uint8'), np.ones((13, 13)))); cut = {}
    for idx, name in enumerate(names):
        if not name: continue
        ids = [i for i in range(1, lab_n) if st[i, 4] >= 900 and (int(cen[i][1] * rows / im.height), int(cen[i][0] * cols / im.width)) == (idx // cols, idx % cols)]
        b = a.copy(); b[..., 3] = np.where(np.isin(lab, ids), b[..., 3], 0); cut[name] = trim(Image.fromarray(b))
    f = px / cut[anchor].height
    for name, c in cut.items():
        c = c.resize((round(c.width * f), round(c.height * f)), Image.LANCZOS); c.save(os.path.join(OUT, name + '.webp'), quality=86, method=6)
        POSES[name] = [feet(c), left, round(tall * c.height / px * scale.get(name, 1), 1)]; print(name, c.size, POSES[name])
for k in ['ryan', 'ryancow', 'rcook', 'rbow']: poses(f'act_{k}.webp', 2, 2, [f'{k}_w0', None, f'{k}_roast', f'{k}_fire'], f'{k}_w0', 70, 560)
poses('act_step.webp', 2, 2, ['ryan_w1', 'ryancow_w1', 'rcook_w1', 'rbow_w1'], 'ryan_w1', 70, 560)
poses('act_sam.webp', 3, 2, ['sam_wake', 'sam_stretch', 'sam_point', 'sam_run0', 'sam_run1', 'sam_trot'], 'sam_point', 39, 330)
poses('act_lana.webp', 2, 2, ['lanaout_c', 'lapron_c', 'lsparkle_c', 'lpjs_c'], 'lanaout_c', 37, 330)
for k in ['ryan', 'ryancow', 'rcook', 'rbow']: poses(f'act2_{k}.webp', 2, 2, [f'{k}_sit', f'{k}_push', f'{k}_throw', f'{k}_splat'], f'{k}_push', 68, 540, {f'{k}_sit': .88})
for k in ['vanessa', 'vanchick', 'vapron', 'vsparkle', 'vpjs']: poses(f'act2_{k}.webp', 2, 2, [f'{k}_w0', f'{k}_w1', f'{k}_sit', f'{k}_yay'], f'{k}_w1', 68, 540, {f'{k}_sit': .88})
poses('act2_dogs.webp', 3, 2, ['ace_hay', 'ace_pop', 'ace_shake', 'sam_head', 'piper_head', 'sam_sulk'], 'ace_hay', 40, 330)
poses('act2_bird.webp', 2, 2, ['bird_up', 'bird_down', 'bird_sit', 'bird_peck'], 'bird_sit', 13, 130)
# The tire swing comes apart so the tire can move: everything dark or rope-coloured in its corner is the tire.
sw = np.array(Image.open(os.path.join(OUT, 's_swing.webp')).convert('RGBA')); h, w = sw.shape[:2]; r = sw[..., 0].astype(int); g = sw[..., 1].astype(int); b_ = sw[..., 2].astype(int)
yy, xx = np.mgrid[0:h, 0:w]; d2 = ((xx - .34 * w) / w) ** 2 + ((yy - .705 * h) / h) ** 2; ring = (d2 < .125 ** 2) | ((d2 < .15 ** 2) & (r < 125) & (abs(r - b_) < 40)); rope = (abs(xx - .335 * w) < .035 * w) & (yy > .485 * h) & (yy < .62 * h); hit = (ring | rope) & (sw[..., 3] > 0)
t = sw.copy(); t[..., 3] = np.where(hit, t[..., 3], 0); base = sw.copy(); base[..., 3] = np.where(hit, 0, base[..., 3]); Image.fromarray(t).save(os.path.join(OUT, 's_tire.webp'), quality=88, method=6); Image.fromarray(base).save(os.path.join(OUT, 's_swing0.webp'), quality=88, method=6)
for name, left, tall in [('lana_4', 1, 37), ('lanaout_5', 1, 37), ('ace_0', 0, 40), ('ace_1', 0, 39), ('ace_2', 1, 39), ('ace_3', 1, 34), ('sam_3', 0, 45), ('sam_0', 0, 41)]: POSES[name] = [feet(Image.open(os.path.join(OUT, name + '.webp')).convert('RGBA')), left, tall]
for k in POSES:
    if k.startswith('sam_'): POSES[k][0] = .5  # dogs turn around their middle, not their paws
json.dump(POSES, open(os.path.join(ROOT, 'src', 'data', 'poses.json'), 'w'), indent=0)
