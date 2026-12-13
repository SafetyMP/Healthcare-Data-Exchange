"""Prepare or verify the exact deployable files of a canonical policy revision."""

import argparse
import json
import subprocess
from pathlib import Path


def unique_fields(pairs: list[tuple[str, object]]) -> dict[str, object]:
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise SystemExit("Duplicate field in bundle manifest")
    return fields


def policy_files(directory: Path) -> set[str]:
    names = set()
    for path in directory.glob("*.rego"):
        if path.is_symlink() or not path.is_file():
            raise SystemExit(f"Expected a regular policy file: {path}")
        names.add(path.name)
    return names


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("prepare", "check"))
    parser.add_argument("root", type=Path)
    parser.add_argument("revision")
    parser.add_argument("bundle", type=Path)
    args = parser.parse_args()

    def git(*command: str) -> bytes:
        return subprocess.check_output(["git", "-C", args.root, *command])

    files = {}
    for record in git("ls-tree", "-z", args.revision + ":policy").split(b"\0"):
        if not record:
            continue
        header, name = record.decode().split("\t", 1)
        if not name.endswith(".rego") or name.endswith("_test.rego"):
            continue
        mode, kind, oid = header.split()
        if mode not in ("100644", "100755") or kind != "blob":
            raise SystemExit(f"Invalid policy file in Git: {name}")
        files[name] = git("cat-file", "blob", oid)

    source = args.root / "policy"
    deployable = {
        name for name in policy_files(source) if not name.endswith("_test.rego")
    }
    if not files or deployable != files.keys():
        raise SystemExit("Working policy inventory differs from the named revision")
    for name, data in files.items():
        if (source / name).read_bytes() != data:
            raise SystemExit(f"Working policy differs from the named revision: {name}")

    bundle = args.bundle
    if policy_files(bundle) - files.keys() or any(
        p.parent != bundle for p in bundle.rglob("*.rego")
    ):
        raise SystemExit("Unexpected extra or nested policy in bundle")
    manifest = bundle / ".manifest"
    if manifest.is_symlink():
        raise SystemExit("Expected a regular bundle manifest")
    if args.mode == "prepare":
        if not manifest.exists():
            manifest.write_text('{"roots":["chex"]}\n', encoding="utf-8")
        for name, data in files.items():
            (bundle / name).write_bytes(data)

    if not manifest.is_file():
        raise SystemExit("Missing bundle manifest")
    decoded = json.loads(manifest.read_bytes(), object_pairs_hook=unique_fields)
    if not isinstance(decoded, dict) or decoded.get("roots") != ["chex"]:
        raise SystemExit("Expected only the chex policy root")
    if any(
        not (bundle / name).is_file() or (bundle / name).read_bytes() != data
        for name, data in files.items()
    ):
        raise SystemExit("Bundle differs from the named revision")


if __name__ == "__main__":
    main()
