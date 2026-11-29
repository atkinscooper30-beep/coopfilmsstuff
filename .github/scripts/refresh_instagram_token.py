"""Renew a long-lived Meta token and persist it without files or token output."""
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request


def main():
    token = os.environ.get("INSTAGRAM_ACCESS_TOKEN", "")
    if not token or not os.environ.get("GH_TOKEN") or not os.environ.get("GH_REPO"):
        raise RuntimeError(
            "Set INSTAGRAM_ACCESS_TOKEN and TOKEN_SECRET_WRITER repository secrets "
            "before enabling automatic renewal. See docs/SETUP.md."
        )
    query = urllib.parse.urlencode({"grant_type": "ig_refresh_token", "access_token": token})
    request = urllib.request.Request("https://graph.instagram.com/refresh_access_token?" + query)
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            payload = json.load(response)
    except (urllib.error.URLError, ValueError):
        # urllib errors can include request URLs. Never print those URLs.
        raise RuntimeError("Instagram token renewal failed. Check token age and expiry in Meta.") from None
    refreshed = payload.get("access_token")
    if not isinstance(refreshed, str) or not refreshed or not payload.get("expires_in"):
        raise RuntimeError("Instagram returned an invalid token response.")
    result = subprocess.run(
        ["gh", "secret", "set", "INSTAGRAM_ACCESS_TOKEN", "--repo", os.environ["GH_REPO"]],
        input=refreshed,
        text=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    if result.returncode:
        raise RuntimeError("Renewal could not save the new repository secret. Check TOKEN_SECRET_WRITER permissions.")
    print("Instagram authorization renewed and repository secret replaced.")


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
