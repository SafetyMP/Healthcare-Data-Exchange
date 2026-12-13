"""Exercise local policy preparation and the release check without publishing."""

import hashlib
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class PublicationTest(unittest.TestCase):
    def setUp(self) -> None:
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        root = Path(scratch.name)
        self.scripts = root / "scripts"
        self.scripts.mkdir()
        for name in ("sync-policy-repo.sh", "check-portfolio-cross-repo.sh"):
            shutil.copy(ROOT / "scripts" / name, self.scripts / name)
        shutil.copytree(ROOT / "scripts/lib", self.scripts / "lib")
        shutil.copytree(ROOT / "policy", root / "policy")
        self.bundle = root / "bundle"
        self.env = dict(
            os.environ,
            GIT_DIR=self.git("rev-parse", "--absolute-git-dir"),
            GIT_ALLOW_PROTOCOL="",
            CHEX_PORTFOLIO_MIRROR_PATH=str(self.bundle),
        )
        self.prepare = [self.scripts / "sync-policy-repo.sh", "--prepare", self.bundle]
        subprocess.run(self.prepare, env=self.env, check=True, capture_output=True)
        self.assertFalse((root / ".harness").exists())
        self.pointer = self.bundle / ".harness/canonical-pointer"
        self.assertNotIn("synced_at:", self.pointer.read_text())
        self.assertFalse(list(self.bundle.glob("*_test.rego")))

        # Only these temporary fixtures model a fully synchronized release.
        commit = self.git("rev-parse", "HEAD")
        digest = hashlib.sha256()
        for path in sorted(self.bundle.glob("*.rego")):
            digest.update(path.read_bytes())
        self.sha = digest.hexdigest()
        self.stamp = root / ".harness/policy-sync-stamp"
        self.stamp.parent.mkdir()
        self.stamp.write_text(
            f"published_commit: {commit}\npublished_bundle_hash: {self.sha}\n"
            f"rego_bundle_hash: {self.sha}\n"
        )

    def git(self, *args: str) -> str:
        return subprocess.check_output(["git", "-C", ROOT, *args], text=True).strip()

    def check_release(self, expected: int, message: str) -> None:
        result = subprocess.run(
            [self.scripts / "check-portfolio-cross-repo.sh"],
            env=self.env,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, expected, result.stderr)
        self.assertIn(message, result.stdout + result.stderr)

    def test_preparation_does_not_replace_an_existing_directory(self) -> None:
        result = subprocess.run(
            self.prepare, env=self.env, capture_output=True, check=False
        )
        self.assertNotEqual(result.returncode, 0)
        self.check_release(0, "check-portfolio-cross-repo: ok")

    def test_historical_release_cannot_certify_new_working_policy(self) -> None:
        source = self.scripts.parent / "policy/authz.rego"
        source.write_bytes(source.read_bytes() + b"\n# unpublished change\n")
        sha = hashlib.sha256()
        for path in sorted(source.parent.glob("*.rego")):
            if not path.name.endswith("_test.rego"):
                sha.update(path.read_bytes())
        self.stamp.write_text(
            self.stamp.read_text().replace(
                f"rego_bundle_hash: {self.sha}", f"rego_bundle_hash: {sha.hexdigest()}"
            )
        )
        self.check_release(1, "Publication pending")

    def test_ambiguous_pointer_is_rejected(self) -> None:
        self.pointer.write_text(
            self.pointer.read_text() + f" rego_bundle_hash: {self.sha}\n"
        )
        self.check_release(1, "expected one canonical rego_bundle_hash")

    def test_empty_addition_changes_inventory_even_with_the_same_digest(self) -> None:
        (self.bundle / "extra.rego").touch()
        self.check_release(1, "Unexpected extra or nested policy")

    def test_ambiguous_root_is_rejected(self) -> None:
        (self.bundle / ".manifest").write_text('{"roots":[""],"roots":["chex"]}')
        self.check_release(1, "Duplicate field in bundle manifest")

    def test_pointer_cannot_substitute_a_different_commit(self) -> None:
        self.pointer.write_text(
            self.pointer.read_text().replace(self.git("rev-parse", "HEAD"), "0" * 40)
        )
        self.check_release(1, "MISMATCH canonical repository or published commit")


if __name__ == "__main__":
    unittest.main()
