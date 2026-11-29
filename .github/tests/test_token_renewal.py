import importlib.util
import io
import os
from pathlib import Path
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location(
    "renew_token", Path(__file__).parents[1] / "scripts" / "refresh_instagram_token.py"
)
renew = importlib.util.module_from_spec(spec)
spec.loader.exec_module(renew)


class TokenRenewalTests(unittest.TestCase):
    def setUp(self):
        self.environment = patch.dict(os.environ, {
            "INSTAGRAM_ACCESS_TOKEN": "old-secret-token",
            "GH_TOKEN": "repository-secret-writer",
            "GH_REPO": "owner/portfolio",
        }, clear=True)
        self.environment.start()
        self.addCleanup(self.environment.stop)

    @patch.object(renew.urllib.request, "urlopen")
    def test_missing_secret_writer_fails_before_contacting_meta(self, request):
        del os.environ["GH_TOKEN"]
        with self.assertRaisesRegex(RuntimeError, "TOKEN_SECRET_WRITER"):
            renew.main()
        request.assert_not_called()

    @patch.object(renew.urllib.request, "urlopen")
    def test_request_failure_never_includes_token_or_url(self, request):
        request.side_effect = urllib.error.URLError("https://host/?access_token=old-secret-token")
        with self.assertRaises(RuntimeError) as error:
            renew.main()
        self.assertNotIn("old-secret-token", str(error.exception))
        self.assertNotIn("https://", str(error.exception))

    @patch.object(renew.subprocess, "run")
    @patch.object(renew.urllib.request, "urlopen")
    def test_invalid_response_is_not_saved(self, request, command):
        request.return_value.__enter__.return_value = io.StringIO('{"expires_in": 5000}')
        with self.assertRaisesRegex(RuntimeError, "invalid token response"):
            renew.main()
        command.assert_not_called()

    @patch.object(renew.subprocess, "run")
    @patch.object(renew.urllib.request, "urlopen")
    def test_new_secret_is_only_sent_on_stdin(self, request, command):
        request.return_value.__enter__.return_value = io.StringIO(
            '{"access_token":"replacement-secret", "expires_in":5184000}'
        )
        command.return_value.returncode = 0
        with patch("sys.stdout", new_callable=io.StringIO) as output:
            renew.main()
        args, kwargs = command.call_args
        self.assertEqual(kwargs["input"], "replacement-secret")
        self.assertNotIn("replacement-secret", " ".join(args[0]))
        self.assertNotIn("replacement-secret", output.getvalue())
        self.assertEqual(args[0][-1], "owner/portfolio")


if __name__ == "__main__":
    unittest.main()
