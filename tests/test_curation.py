import json
import os
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from curation import DEFAULT_CONFIG, DIMENSIONS, atomic_json, inspect_image, publish, select_items, validate_analysis, validate_override
from sync_instagram import Instagram, SafeAPIError, RUBRIC_VERSION, sync
from review_server import handler_class
from http.server import HTTPServer


def photo(media_id, score=90, hash_value='0000000000000000', **kw):
    return {'id': media_id, 'type': 'image', 'score': score, 'hash': hash_value,
            'category': 'sports', 'title': 'Test fixture', 'alt': 'Synthetic test fixture',
            'permalink': 'https://www.instagram.com/p/example/', **kw}


def analysis(score=90):
    return {'category': 'sports', 'title': 'Test fixture', 'alt': 'Synthetic test fixture',
            'reason': 'Synthetic fixture for automated tests only.',
            'scores': {key: score for key in DIMENSIONS}}


class SelectionTests(unittest.TestCase):
    def test_stronger_duplicate_replaces_weaker_independent_of_input_order(self):
        a, b = photo('1', 84), photo('2', 94)
        self.assertEqual([item['id'] for item in select_items([a, b], {}, {})], ['2'])
        self.assertEqual([item['id'] for item in select_items([b, a], {}, {})], ['2'])

    def test_pinned_bypasses_threshold_duplicates_and_quota(self):
        items = [photo('1', 40), photo('2', 99)]
        overrides = {'1': {'pinned': True}, '2': {'pinned': True}}
        self.assertEqual(len(select_items(items, overrides, {'maxImages': 1})), 2)

    def test_removal_wins_over_pin(self):
        self.assertEqual(select_items([photo('1')], {'1': {'pinned': True, 'status': 'rejected'}}, {}), [])

    def test_manual_score_category_and_approval_overrides(self):
        result = select_items([photo('1', 50)], {'1': {'status': 'approved', 'category': 'portraits', 'score': 70}}, {})
        self.assertEqual((result[0]['category'], result[0]['score']), ('portraits', 70))

    def test_video_requires_manual_choice(self):
        video = photo('1', 100, type='video', category='videography')
        self.assertEqual(select_items([video], {}, {}), [])
        self.assertEqual(len(select_items([video], {'1': {'status': 'approved'}}, {})), 1)

    def test_category_quota_preserves_other_categories(self):
        items = [photo('1', 99), photo('2', 95, 'ffffffffffffffff'), photo('3', 90, '0f0f0f0f0f0f0f0f', category='portraits')]
        self.assertEqual([i['id'] for i in select_items(items, {}, {'maxPerCategory': 1})], ['1', '3'])

    def test_invalid_vision_scores_fail_instead_of_fabricating(self):
        for invalid in (float('nan'), 101, -1, True, '91'):
            value = analysis()
            value['scores']['composition'] = invalid
            with self.assertRaises(ValueError):
                validate_analysis(value)
        value = analysis()
        del value['scores']['lighting']
        with self.assertRaises(ValueError):
            validate_analysis(value)

    def test_scores_weighted_without_engagement(self):
        value = analysis(80)
        value['scores']['composition'] = 100
        value['likes'] = 999999
        self.assertEqual(validate_analysis(value)['score'], 84)

    def test_model_cannot_override_identity_paths_or_links(self):
        value = {**analysis(), 'id': '../escape', 'hash': '../../escape',
                 'sourceFile': '/etc/passwd', 'permalink': 'javascript:alert(1)', 'score': 100}
        result = validate_analysis(value)
        self.assertEqual(set(result), {'category', 'alt', 'title', 'reason', 'scores', 'score'})
        self.assertEqual(result['score'], 90)

    def test_invalid_override_cannot_escape_schema(self):
        for override in ({'category': '../secrets'}, {'sourceFile': '/etc/passwd'}, {'score': float('nan')}):
            with self.assertRaises(ValueError):
                validate_override(override)


class PaginationTests(unittest.TestCase):
    def test_every_parent_and_carousel_child_is_paginated(self):
        client = Instagram('secret')
        calls = []
        responses = {
            ('7/media', None): {'data': [{'id': '11', 'media_type': 'CAROUSEL_ALBUM', 'permalink': 'https://instagram.com/p/parent/', 'timestamp': 'date'}], 'paging': {'next': 'https://graph.instagram.com/?access_token=secret', 'cursors': {'after': 'parents2'}}},
            ('11/children', None): {'data': [{'id': '101', 'media_type': 'IMAGE'}], 'paging': {'next': 'anything', 'cursors': {'after': 'children2'}}},
            ('11/children', 'children2'): {'data': [{'id': '102', 'media_type': 'IMAGE'}]},
            ('7/media', 'parents2'): {'data': [{'id': '12', 'media_type': 'IMAGE', 'permalink': 'https://instagram.com/p/next/'}]},
        }
        def get(endpoint, params):
            calls.append((endpoint, dict(params)))
            return responses[(endpoint, params.get('after'))]
        client.get = get
        result = list(client.media('7'))
        self.assertEqual([i['id'] for i in result], ['101', '102', '12'])
        self.assertEqual(result[1]['permalink'], 'https://instagram.com/p/parent/')
        self.assertTrue(all('permalink' not in p['fields'] for endpoint, p in calls if endpoint.endswith('/children')))
        self.assertTrue(all('access_token' not in p for _, p in calls))

    def test_repeated_cursor_fails_instead_of_infinite_loop(self):
        client = Instagram('secret')
        client.get = lambda *_: {'data': [], 'paging': {'next': 'link', 'cursors': {'after': 'same'}}}
        with self.assertRaises(SafeAPIError):
            list(client.pages('7/media', 'id'))


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.source = self.root / '.cache/instagram/1.jpg'
        self.source.parent.mkdir(parents=True)
        Image.new('RGB', (2200, 1400), '#8f7766').save(self.source)
        self.item = photo('1', sourceFile='.cache/instagram/1.jpg', **inspect_image(self.source))
        atomic_json(self.root / 'public/data/portfolio.json', {'items': [{'id': 'old'}]})

    def tearDown(self):
        self.temp.cleanup()

    def test_responsive_optimized_output_and_no_source_url_leak(self):
        result = publish({'items': [self.item]}, {}, DEFAULT_CONFIG, self.root)
        item = result['items'][0]
        self.assertIn('640w', item['srcSet'])
        self.assertIn('1280w', item['srcSet'])
        self.assertIn('1920w', item['srcSet'])
        self.assertTrue((self.root / 'public' / item['src']).exists())
        self.assertNotIn('sourceFile', item)
        self.assertEqual((item['width'], item['height']), (2200, 1400))
        with Image.open(self.root / 'public' / item['src']) as optimized:
            self.assertEqual(optimized.width, 1280)
            self.assertFalse(optimized.getexif())

    def test_invalid_catalog_paths_and_links_preserve_publication(self):
        before = (self.root / 'public/data/portfolio.json').read_bytes()
        for changed in ({'id': '../escape'}, {'hash': '../../escape'}, {'sourceFile': '/etc/passwd'},
                        {'permalink': 'javascript:alert(1)'}):
            with self.assertRaises(ValueError):
                publish({'items': [{**self.item, **changed}]}, {}, DEFAULT_CONFIG, self.root)
            self.assertEqual((self.root / 'public/data/portfolio.json').read_bytes(), before)

    def test_changed_pixels_with_same_perceptual_hash_get_new_public_asset(self):
        old = publish({'items': [self.item]}, {}, DEFAULT_CONFIG, self.root)['items'][0]
        old_source = old['src']
        Image.new('RGB', (2200, 1400), '#3333ff').save(self.source)
        metadata = inspect_image(self.source)
        self.assertEqual(metadata['hash'], self.item['hash'])
        changed = {**self.item, **metadata}
        new = publish({'items': [changed]}, {}, DEFAULT_CONFIG, self.root)['items'][0]
        self.assertNotEqual(new['src'], old_source)
        with Image.open(self.root / 'public' / new['src']) as image:
            red, green, blue = image.getpixel((0, 0))
            self.assertGreater(blue, red + 100)

    def test_missing_source_preserves_published_index(self):
        self.item['sourceFile'] = '.cache/instagram/missing.jpg'
        before = (self.root / 'public/data/portfolio.json').read_bytes()
        with self.assertRaises(FileNotFoundError):
            publish({'items': [self.item]}, {}, DEFAULT_CONFIG, self.root)
        self.assertEqual((self.root / 'public/data/portfolio.json').read_bytes(), before)

    def test_incomplete_api_scan_preserves_existing_portfolio_and_catalog(self):
        class BrokenClient:
            def get(self, *_):
                return {'data': [{'user_id': '7', 'username': 'coopfilmsstuff'}]}
            def media(self, *_):
                yield {'id': '1', 'parentId': '1', 'media_type': 'IMAGE', 'permalink': 'https://instagram.com/p/example/'}
                raise SafeAPIError('page failed')
        atomic_json(self.root / 'data/catalog.json', {'items': []})
        before = (self.root / 'public/data/portfolio.json').read_bytes()
        catalog_before = (self.root / 'data/catalog.json').read_bytes()
        with patch.dict(os.environ, {}, clear=True), self.assertRaises(SafeAPIError):
            sync(self.root, client=BrokenClient(), vision=lambda _: analysis())
        self.assertEqual((self.root / 'public/data/portfolio.json').read_bytes(), before)
        self.assertEqual((self.root / 'data/catalog.json').read_bytes(), catalog_before)

    def test_cached_analysis_not_rescored_and_deleted_media_removed(self):
        old = {**self.item, **analysis(), 'score': 90, 'analysisModel': 'injected-test-model', 'rubricVersion': RUBRIC_VERSION}
        atomic_json(self.root / 'data/catalog.json', {'items': [old, photo('999')]})
        class Client:
            def get(self, *_):
                return {'user_id': '7', 'username': 'coopfilmsstuff'}
            def media(self, *_):
                return iter([{'id': '1', 'parentId': '1', 'media_type': 'IMAGE', 'permalink': 'https://instagram.com/p/example/'}])
        def never(_):
            raise AssertionError('Existing image should not be rescored')
        with patch.dict(os.environ, {}, clear=True):
            catalog, _ = sync(self.root, client=Client(), vision=never)
        self.assertEqual([i['id'] for i in catalog['items']], ['1'])

    def test_model_rubric_and_source_change_invalidate_ai_cache(self):
        class Client:
            def get(self, *_):
                return {'user_id': '7', 'username': 'coopfilmsstuff'}
            def media(self, *_):
                return iter([{'id': '1', 'parentId': '1', 'media_type': 'IMAGE', 'permalink': 'https://instagram.com/p/example/'}])
        for changed in ({'analysisModel': 'different-model'}, {'rubricVersion': 0}, {'contentHash': 'changed-source'}):
            old = {**self.item, **analysis(), 'score': 90, 'analysisModel': 'injected-test-model',
                   'rubricVersion': RUBRIC_VERSION, **changed}
            atomic_json(self.root / 'data/catalog.json', {'items': [old]})
            calls = []
            with patch.dict(os.environ, {}, clear=True):
                sync(self.root, client=Client(), vision=lambda path: calls.append(path) or analysis())
            self.assertEqual(len(calls), 1)

    def test_rejected_catalog_item_stays_rejected_after_reanalysis(self):
        atomic_json(self.root / 'data/catalog.json', {'items': [{**self.item, 'status': 'rejected'}]})
        class Client:
            def get(self, *_):
                return {'user_id': '7', 'username': 'coopfilmsstuff'}
            def media(self, *_):
                return iter([{'id': '1', 'parentId': '1', 'media_type': 'IMAGE', 'permalink': 'https://instagram.com/p/example/'}])
        with patch.dict(os.environ, {}, clear=True):
            _, result = sync(self.root, client=Client(), vision=lambda _: analysis())
        self.assertEqual(result['items'], [])

    def test_reanalysis_budget_preserves_existing_unchanged_portfolio_items(self):
        old = {**self.item, **analysis(), 'score': 90, 'analysisModel': 'old-model', 'rubricVersion': 0}
        atomic_json(self.root / 'data/catalog.json', {'items': [old]})
        atomic_json(self.root / 'data/curation.json', {'maxNewAnalyses': 0})
        class Client:
            def get(self, *_):
                return {'user_id': '7', 'username': 'coopfilmsstuff'}
            def media(self, *_):
                return iter([{'id': '1', 'parentId': '1', 'media_type': 'IMAGE', 'permalink': 'https://instagram.com/p/example/'}])
        with patch.dict(os.environ, {}, clear=True):
            catalog, result = sync(self.root, client=Client(), vision=lambda _: self.fail('Budget must prevent model call'))
        self.assertEqual(catalog['deferredAnalyses'], 1)
        self.assertEqual([item['id'] for item in result['items']], ['1'])
        self.assertTrue(catalog['items'][0]['analysisPending'])

    def test_wrong_account_aborts(self):
        class WrongClient:
            def get(self, *_):
                return {'data': [{'user_id': '7', 'username': 'someone_else'}]}
        with patch.dict(os.environ, {}, clear=True), self.assertRaises(SafeAPIError):
            sync(self.root, client=WrongClient(), vision=lambda _: analysis())


class ReviewerSecurityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        atomic_json(self.root / 'data/catalog.json', {'items': [photo('1')]})
        self.server = HTTPServer(('127.0.0.1', 0), lambda *_: None)
        self.port = self.server.server_address[1]
        self.server.RequestHandlerClass = handler_class(self.root, self.port, 'test-token')
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f'http://127.0.0.1:{self.port}'

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.temp.cleanup()

    def post(self, origin, token='test-token'):
        return urlopen(Request(self.base + '/api/overrides', data=json.dumps({'id': '1', 'override': {'status': 'rejected'}}).encode(), headers={'Origin': origin, 'X-Review-Token': token, 'Content-Type': 'application/json'}))

    def test_cross_origin_post_and_wrong_token_rejected(self):
        for origin, token in [('https://evil.example', 'test-token'), (self.base, 'wrong')]:
            with self.assertRaises(HTTPError) as raised:
                self.post(origin, token)
            self.assertEqual(raised.exception.code, 403)
        self.assertFalse((self.root / 'data/overrides.json').exists())

    def test_authorized_local_override_saved(self):
        with self.post(self.base) as response:
            self.assertEqual(response.status, 200)
        self.assertEqual(json.loads((self.root / 'data/overrides.json').read_text()), {'1': {'status': 'rejected'}})

    def test_dns_rebinding_host_rejected(self):
        request = Request(self.base + '/api/catalog', headers={'Host': 'evil.example'})
        with self.assertRaises(HTTPError) as raised:
            urlopen(request)
        self.assertEqual(raised.exception.code, 403)


if __name__ == '__main__':
    unittest.main()
