"""Deterministic portfolio selection, image preparation and safe publication."""
from __future__ import annotations
import copy
import hashlib
import json
import os
import re
from urllib.parse import urlparse
import tempfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageOps
import imagehash

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ('sports', 'portraits', 'events', 'videography', 'graphic-design')
DIMENSIONS = {'composition': .2, 'sharpness': .15, 'lighting': .15, 'color': .12,
              'storytelling': .15, 'isolation': .10, 'professional': .13}
DEFAULT_CONFIG = {'minimumScore': 82, 'maxImages': 30, 'maxPerCategory': 10,
                  'duplicateDistance': 6, 'maxNewAnalyses': 40, 'featuredCount': 6}


def now():
    return datetime.now(timezone.utc).isoformat()


def read_json(path, default=None):
    return json.loads(path.read_text()) if path.exists() else copy.deepcopy(default)


def atomic_json(path: Path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix='.' + path.name, dir=path.parent)
    try:
        with os.fdopen(fd, 'w') as handle:
            json.dump(value, handle, indent=2, ensure_ascii=False)
            handle.write('\n')
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def validate_override(value):
    if not isinstance(value, dict):
        raise ValueError('Override must be an object')
    allowed = {'status', 'pinned', 'score', 'category', 'title', 'alt'}
    if set(value) - allowed:
        raise ValueError('Unsupported override fields')
    if value.get('status', 'auto') not in ('auto', 'approved', 'rejected'):
        raise ValueError('Invalid status')
    if 'pinned' in value and not isinstance(value['pinned'], bool):
        raise ValueError('Pinned must be a boolean')
    if 'score' in value and (isinstance(value['score'], bool) or not isinstance(value['score'], (int, float)) or not 0 <= value['score'] <= 100):
        raise ValueError('Score must be between 0 and 100')
    if 'category' in value and value['category'] not in CATEGORIES:
        raise ValueError('Invalid category')
    for field in ('title', 'alt'):
        if field in value and (not isinstance(value[field], str) or not 1 <= len(value[field]) <= 500):
            raise ValueError(f'Invalid {field}')
    return value


def validate_analysis(value):
    if not isinstance(value, dict) or value.get('category') not in CATEGORIES:
        raise ValueError('Invalid vision category')
    if value['category'] == 'videography':
        raise ValueError('A photograph cannot be categorized as videography')
    scores = value.get('scores', {})
    if set(scores) != set(DIMENSIONS):
        raise ValueError('Vision response must include every scoring dimension')
    for score in scores.values():
        if isinstance(score, bool) or not isinstance(score, (int, float)) or not 0 <= score <= 100:
            raise ValueError('Vision scores must be numbers from 0 to 100')
    for field in ('alt', 'title', 'reason'):
        if not isinstance(value.get(field), str) or not value[field].strip() or len(value[field]) > 1500:
            raise ValueError(f'Invalid vision {field}')
    # Model output is untrusted: never allow it to override IDs, hashes or paths.
    return {key: value[key] for key in ('category', 'alt', 'title', 'reason')} | {
        'scores': dict(scores),
        'score': round(sum(scores[key] * weight for key, weight in DIMENSIONS.items()), 1),
    }


def effective(item, override):
    validate_override(override)
    result = copy.deepcopy(item)
    result.update(override)
    result.setdefault('status', 'auto')
    result.setdefault('pinned', False)
    return result


def similar(a, b, distance):
    if a.get('type') == 'video' or b.get('type') == 'video':
        return a['id'] == b['id']
    if not a.get('hash') or not b.get('hash'):
        return a['id'] == b['id']
    return (imagehash.hex_to_hash(a['hash']) - imagehash.hex_to_hash(b['hash'])) <= distance


def select_items(items, overrides, config):
    """Pinned assets override quotas/dedup; approval bypasses score, not duplicates.

    Rejection always wins. Selection is recalculated from the entire catalog so
    a stronger new photo displaces the weaker image in its similarity cluster.
    """
    cfg = {**DEFAULT_CONFIG, **config}
    candidates = [effective(item, overrides.get(item['id'], {})) for item in items]
    candidates = [item for item in candidates if item['status'] != 'rejected' and
                  (item['pinned'] or item['status'] == 'approved' or
                   (item.get('type', 'image') == 'image' and item.get('score', 0) >= cfg['minimumScore']))]
    candidates.sort(key=lambda item: (not item['pinned'], item['status'] != 'approved',
                                      -item.get('score', 0), item['id']))
    chosen, counts = [], Counter()
    for item in candidates:
        if item['pinned']:
            chosen.append(item)
            counts[item['category']] += 1
            continue
        if len(chosen) >= cfg['maxImages'] or counts[item['category']] >= cfg['maxPerCategory']:
            continue
        if any(similar(item, other, cfg['duplicateDistance']) for other in chosen):
            continue
        chosen.append(item)
        counts[item['category']] += 1
    return chosen


def load_image(path):
    with Image.open(path) as original:
        image = ImageOps.exif_transpose(original).convert('RGB')
        image.load()
    return image


def inspect_image(path):
    image = load_image(path)
    return {'hash': str(imagehash.phash(image)), 'contentHash': hashlib.sha256(path.read_bytes()).hexdigest(),
            'width': image.width, 'height': image.height}


def publish(catalog, overrides, config, root=ROOT):
    """Write assets first, atomically replace public index last; never remove live assets on failure."""
    selected = select_items(catalog['items'], overrides, config)
    target = root / 'public/media'
    target.mkdir(parents=True, exist_ok=True)
    published = []
    active_names = set()
    for index, item in enumerate(selected):
        if not re.fullmatch(r'[0-9]+', str(item.get('id', ''))):
            raise ValueError('Invalid catalog media identifier')
        permalink = urlparse(item.get('permalink', ''))
        if permalink.scheme != 'https' or permalink.hostname not in ('instagram.com', 'www.instagram.com') or permalink.username or permalink.password:
            raise ValueError('Invalid Instagram permalink')
        if item.get('type', 'image') == 'video':
            # Instagram-hosted video links expire. Use parent permalink instead of caching large media.
            published.append({key: item[key] for key in ('id', 'title', 'alt', 'category', 'permalink', 'type') if key in item} | {'featured': False})
            continue
        if not re.fullmatch(r'[0-9a-f]{16}', item.get('hash', '')):
            raise ValueError('Invalid perceptual image hash')
        source = (root / item['sourceFile']).resolve()
        if not source.is_relative_to((root / '.cache/instagram').resolve()):
            raise ValueError('Image source must be within the local Instagram cache')
        image = load_image(source)
        content_hash = hashlib.sha256(source.read_bytes()).hexdigest()
        if item.get('contentHash') != content_hash:
            raise ValueError('Source changed since analysis; run sync before publishing')
        variants = []
        widths = sorted(set(min(image.width, width) for width in (640, 1280, 1920)))
        for width in widths:
            name = f"{item['id']}-{content_hash[:24]}-{width}.webp"
            output = target / name
            active_names.add(name)
            if not output.exists():
                resized = image.copy()
                resized.thumbnail((width, round(width * image.height / image.width)), Image.Resampling.LANCZOS)
                temporary = target / ('.' + name + '.tmp')
                try:
                    resized.save(temporary, 'WEBP', quality=86, method=6)
                    os.replace(temporary, output)
                finally:
                    temporary.unlink(missing_ok=True)
            variants.append({'src': 'media/' + name, 'width': width})
        base = next((variant for variant in variants if variant['width'] >= 1280), variants[-1])
        published.append({key: item[key] for key in ('id', 'title', 'alt', 'category', 'score', 'permalink')} | {
            'src': base['src'], 'srcSet': ', '.join(f"{v['src']} {v['width']}w" for v in variants),
            'width': image.width, 'height': image.height, 'type': 'image',
            'featured': index < config.get('featuredCount', 6),
        })
    result = {'updatedAt': now(), 'items': published}
    atomic_json(root / 'public/data/portfolio.json', result)
    # Index already switched successfully; delete only this pipeline's obsolete optimized variants.
    for path in target.glob('*.webp'):
        if path.name not in active_names and path.name.split('-')[0].isdigit():
            path.unlink()
    return result
