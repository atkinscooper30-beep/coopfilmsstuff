"""Exercise the actual job conditions across setup, manual and scheduled runs.

The small extraction only accepts the one-line job `if` format used here; it
fails if that format changes. No YAML dependency is needed in CI.
"""
from pathlib import Path
import re
from types import SimpleNamespace
import unittest

WORKFLOWS = Path(__file__).parents[1] / 'workflows'


def job_condition(filename, job):
    source = (WORKFLOWS / filename).read_text()
    match = re.search(r'^  ' + re.escape(job) + r':\n(.*?)(?=^  \w+:|\Z)', source, re.M | re.S)
    if not match:
        raise AssertionError(f'Missing job {job}')
    condition = re.search(r'^    if: (.+)$', match[1], re.M)
    if not condition:
        raise AssertionError(f'Missing one-line condition for {job}')
    expression = condition[1].strip()
    if expression.startswith('${{'):
        if not expression.endswith('}}'):
            raise AssertionError('Unclosed GitHub expression')
        expression = expression[3:-2].strip()
    return expression


def allows(filename, job, *, event='schedule', enabled='', synchronize=False,
           sync_result='skipped', build_result='skipped', cancelled=False):
    expression = job_condition(filename, job)
    expression = expression.replace('&&', ' and ').replace('||', ' or ')
    expression = re.sub(r'!(?!=)', 'not ', expression)
    # The expression is trusted repository test input, like any test module.
    context = {
        'github': SimpleNamespace(event_name=event),
        'vars': SimpleNamespace(INSTAGRAM_SYNC_ENABLED=enabled,
                                INSTAGRAM_TOKEN_RENEWAL_ENABLED=enabled),
        'inputs': SimpleNamespace(synchronize=synchronize),
        'needs': SimpleNamespace(synchronize=SimpleNamespace(result=sync_result),
                                 build=SimpleNamespace(result=build_result)),
        'cancelled': lambda: cancelled,
    }
    return bool(eval(expression, {'__builtins__': {}}, context))


class WorkflowGateTests(unittest.TestCase):
    def test_unconfigured_and_disabled_schedules_skip_all_work(self):
        for enabled in ('', 'false', '0'):
            with self.subTest(enabled=enabled):
                self.assertFalse(allows('publish.yml', 'synchronize', enabled=enabled))
                self.assertFalse(allows('publish.yml', 'build', enabled=enabled))
                self.assertFalse(allows('publish.yml', 'deploy', enabled=enabled))
                self.assertFalse(allows('refresh-instagram-token.yml', 'renew', enabled=enabled))

    def test_enabled_schedules_sync_and_only_deploy_successful_result(self):
        self.assertTrue(allows('publish.yml', 'synchronize', enabled='true'))
        self.assertTrue(allows('refresh-instagram-token.yml', 'renew', enabled='true'))
        self.assertTrue(allows('publish.yml', 'build', enabled='true', sync_result='success'))
        self.assertTrue(allows('publish.yml', 'deploy', build_result='success'))
        for result in ('failure', 'cancelled', 'skipped'):
            self.assertFalse(allows('publish.yml', 'build', enabled='true', sync_result=result))
            self.assertFalse(allows('publish.yml', 'deploy', build_result=result))

    def test_explicit_manual_sync_and_renewal_do_not_require_enable_flags(self):
        self.assertTrue(allows('publish.yml', 'synchronize', event='workflow_dispatch', synchronize=True))
        self.assertTrue(allows('refresh-instagram-token.yml', 'renew', event='workflow_dispatch'))
        self.assertFalse(allows('publish.yml', 'build', event='workflow_dispatch', sync_result='failure'))

    def test_push_and_manual_deployment_work_before_instagram_setup(self):
        for event in ('push', 'workflow_dispatch'):
            with self.subTest(event=event):
                self.assertFalse(allows('publish.yml', 'synchronize', event=event))
                self.assertTrue(allows('publish.yml', 'build', event=event))
                self.assertTrue(allows('publish.yml', 'deploy', event=event, build_result='success'))

    def test_cancelled_runs_do_not_build_or_deploy(self):
        self.assertFalse(allows('publish.yml', 'build', sync_result='success', cancelled=True))
        self.assertFalse(allows('publish.yml', 'deploy', build_result='success', cancelled=True))


if __name__ == '__main__':
    unittest.main()
