#!/usr/bin/env python3
"""fal14.py submit [name ...] | poll | fetch : Venus's fourteen three-second clips on fal (Kling 4.0, image to video, 720p).
The key is read from ~/.fal/.env (FAL_KEY=...) and never printed. First frames: v14/f-plain.jpg and v14/f-hNN.jpg (lab8/video/frames.py makes them)."""
import os, sys, json, pathlib, time, urllib.request
for line in pathlib.Path(os.path.expanduser('~/.fal/.env')).read_text().splitlines():
    if line.startswith('FAL_KEY='): os.environ['FAL_KEY'] = line.split('=', 1)[1].strip()
import fal_client
APP = 'kling/v4/image-to-video'; HERE = pathlib.Path(__file__).resolve().parent; JOBS = HERE / 'jobs14.json'; OUT = HERE / 'v14'
STYLE = " Her long red hair and pink shawl move softly and naturally. The round gold halo behind her head stays perfectly still. Static camera, no zoom, no cuts. Keep exactly the flat enamel illustration style of the image, with its fine gold outlines, gold leaf, pearls and roses; the pure black background stays pure black."
Q = "In one quick, graceful movement the goddess "
PLAN = {  # name: (first frame, what she does, loop)
    'enter': ('f-plain.jpg', "The goddess slowly opens her eyes, lifts her chin and gives the viewer a small gracious nod of greeting, a faint smile on her lips.", False),
    'idle': ('f-plain.jpg', "The goddess stays almost still, breathing softly; her hair and shawl stir very slightly; she blinks once, slowly. Only very subtle motion, and she ends exactly as she began.", True),
    'h01': ('f-plain.jpg', Q + "raises her hand mirror in front of her face, glances at her reflection and gives a small pleased smile.", False),
    'h02': ('f-h02.jpg', Q + "turns to the red purse of gold coins floating beside her, takes it in her free hand, weighs it with a little bounce and smiles, pleased.", False),
    'h03': ('f-h03.jpg', Q + "takes the sealed letter floating beside her with her free hand, tilts it toward herself and reads it with a raised eyebrow and an amused smile.", False),
    'h04': ('f-h04.jpg', Q + "reaches for the small glowing lantern floating beside her, draws it close to her chest and closes her eyes contentedly in its warm light.", False),
    'h05': ('f-h05.jpg', Q + "takes the mask with the red rose floating beside her, holds it playfully in front of the lower half of her face and peeps over it with smiling eyes.", False),
    'h06': ('f-h06.jpg', Q + "takes the spool of blue thread floating beside her, draws a length of thread out between her fingers and gives a small resigned sigh.", False),
    'h07': ('f-h07.jpg', Q + "takes the pair of linked gold rings floating beside her and holds them out toward the viewer with a warm, open smile, as if offering them.", False),
    'h08': ('f-h08.jpg', Q + "takes the heart-shaped padlock with its little key floating beside her, clasps it to her chest and lowers her eyes, keeping a secret.", False),
    'h09': ('f-h09.jpg', Q + "lifts the little sailing ship floating beside her onto her open palm, blows gently into its sails and watches it with a far-away look, chin raised.", False),
    'h10': ('f-h10.jpg', Q + "takes the jewelled crown floating beside her and sets it on her own head, then lifts her chin, poised and proud.", False),
    'h11': ('f-h11.jpg', Q + "takes the golden goblet floating beside her by its stem, raises it toward the viewer in a small toast and takes a sip.", False),
    'h12': ('f-h12.jpg', "The goddess glances at the tiny canopy bed floating beside her, covers a yawn with the back of her free hand and lets her eyes droop sleepily, her head sinking to one side.", False),
}
jobs = json.loads(JOBS.read_text()) if JOBS.exists() else {}
if sys.argv[1] == 'submit':
    urls = {}
    for name in (sys.argv[2:] or list(PLAN)):
        img, prompt, loop = PLAN[name]
        if img not in urls: urls[img] = fal_client.upload_file(str(OUT / img))
        args = {'prompt': prompt + STYLE, 'start_image_url': urls[img], 'duration': 3, 'resolution': '720p'}
        if loop: args['end_image_url'] = urls[img]
        h = fal_client.submit(APP, arguments=args); old = jobs.get(name); jobs[name] = {'id': h.request_id, 't': time.time(), 'tries': (old or {}).get('tries', 0) + 1}; print(name, 'submitted')
    JOBS.write_text(json.dumps(jobs, indent=1))
elif sys.argv[1] == 'poll':
    done = 0
    for name, j in jobs.items():
        if j.get('video'): done += 1; continue
        st = fal_client.status(APP, j['id'], with_logs=False); kind = type(st).__name__
        if kind == 'Completed':
            try: j['video'] = fal_client.result(APP, j['id'])['video']['url']; done += 1
            except Exception as e: j['error'] = str(e)[:300]; print(name, 'ERROR', j['error'])
    JOBS.write_text(json.dumps(jobs, indent=1)); print('done', done, 'of', len(jobs), '|', ' '.join(n for n, j in jobs.items() if not j.get('video')))
else:
    for name, j in jobs.items():
        f = OUT / (name + '.mp4')
        if j.get('video') and not f.exists(): urllib.request.urlretrieve(j['video'], str(f) + '.part'); os.replace(str(f) + '.part', f); print('fetched', name, f.stat().st_size)
