#!/usr/bin/env python3
"""IRUDITEGIA-008 A/B: verify and archive existing source assets, never publish.
Dry-run is the default. Upload uses the Storage API, not SQL metadata.
Uses only Python's standard library. No Servier website downloads.
"""
import argparse, concurrent.futures, hashlib, json, os, pathlib, re, urllib.error, urllib.parse, urllib.request, zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs/iruditegia"
PROJECT = "https://gmwgwttwzkgyljevddul.supabase.co"
BUCKET = "osahitz-iruditegia-originals"
MIMES = {".png": "image/png", ".svg": "image/svg+xml", ".emf": "application/octet-stream"}
LIMIT = 5 * 1024 * 1024

def sha(data):
    return hashlib.sha256(data).hexdigest()

def git_blob(data):
    return hashlib.sha1(("blob %d\0" % len(data)).encode() + data).hexdigest()

def safe_read(base, rel):
    base = base.resolve()
    target = (base / rel).resolve()
    if not target.is_relative_to(base) or not target.is_file() or target.stat().st_size > LIMIT:
        raise ValueError("Invalid input path or file size: " + str(rel))
    return target.read_bytes()

def make_inventory(archive):
    servier = json.loads((DOCS / "servier-extraction-007.json").read_text())
    icons = json.loads((DOCS / "healthicons-catalog.json").read_text())
    if len(servier["assets"]) != 234 or len(icons["items"]) != 775:
        raise ValueError("Unexpected source inventory; review before importing")
    records, payload = [], {}
    def add(data, ext, origin):
        digest = sha(data)
        path = "sha256/" + digest + ext
        if not data or len(data) > LIMIT or ext not in MIMES:
            raise ValueError("Unsupported or oversized original")
        if path in payload and payload[path] != data:
            raise ValueError("Content address collision")
        payload[path] = data
        records.append({**origin, "object_path": path, "sha256": digest, "bytes": len(data), "mime": MIMES[ext]})
    for a in servier["assets"]:
        if a["ext"] not in MIMES or not re.fullmatch(r"[a-f0-9]{64}", a["sha256"]):
            raise ValueError("Unexpected original media")
        path = "original-media/" + a["sha256"] + a["ext"]
        if a["archive_path"] != path:
            raise ValueError("Untrusted archive path")
        data = safe_read(archive, path)
        if len(data) != a["bytes"] or sha(data) != a["sha256"]:
            raise ValueError("Servier original does not match the pinned extraction: " + path)
        add(data, a["ext"], {"source": "servier", "license": "CC BY 4.0", "license_url": "https://creativecommons.org/licenses/by/4.0/", "author": "Servier Medical Art", "source_url": "https://smart.servier.com/", "origins": a["origins"], "source_id": a["sha256"]})
    for a in icons["items"]:
        rel = a["relative_path"]
        if not re.fullmatch(r"[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+\.svg", rel):
            raise ValueError("Unexpected icon path: " + rel)
        data = safe_read(ROOT / "public/iruditegia/healthicons/outline", rel)
        if len(data) != a["bytes"] or git_blob(data) != a["sha"] or b"<svg" not in data:
            raise ValueError("Health Icons original mismatch: " + rel)
        add(data, ".svg", {"source": "healthicons", "license": "CC0 1.0", "license_url": "https://creativecommons.org/publicdomain/zero/1.0/", "author": "Health Icons", "source_url": icons["homepage"], "source_commit": icons["source_commit"], "source_id": a["id"], "source_path": rel, "git_blob_sha": a["sha"], "title": a["title"], "category": a["category"], "tags": a["tags"]})
    if len(set((x["source"], x["source_id"]) for x in records)) != 1009:
        raise ValueError("Source identities are not unique")
    inventory = {"schema_version": 1, "batch": "IRUDITEGIA-008AB", "bucket": BUCKET, "status": "private_original_archive_not_published", "source_records": len(records), "unique_objects": len(payload), "unique_bytes": sum(map(len, payload.values())), "records": records}
    return inventory, payload

class Storage:
    def __init__(self):
        # Use the project-specific legacy server key only; never print it.
        self.key = os.environ.get("OPOSIK_STORAGE_SERVICE_ROLE_KEY", "")
        if not self.key:
            raise RuntimeError("Missing protected OPOSIK_STORAGE_SERVICE_ROLE_KEY; no upload attempted.")
    def request(self, method, path, body=None, mime=None):
        headers = {"apikey": self.key, "Authorization": "Bearer " + self.key}
        if mime:
            headers["Content-Type"] = mime
        if method == "POST" and path.startswith("/object/"):
            headers["x-upsert"] = "false"
        # Restrict requests to the intended Supabase project and refuse redirects
        # so the privileged credential cannot be forwarded to another host.
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, *args, **kwargs):
                return None
        req = urllib.request.Request(PROJECT + "/storage/v1" + path, data=body, headers=headers, method=method)
        try:
            with urllib.request.build_opener(NoRedirect()).open(req, timeout=60) as response:
                return response.status, response.read(10 * 1024 * 1024)
        except urllib.error.HTTPError as error:
            data = error.read(8192)
            status = error.code
            try:
                parsed = json.loads(data)
                status = int(parsed.get("statusCode", status))
            except (ValueError, TypeError):
                pass
            return status, data
    def bucket(self):
        code, data = self.request("GET", "/bucket/" + BUCKET)
        if code == 404:
            code, _ = self.request("POST", "/bucket", json.dumps({"id": BUCKET, "name": BUCKET, "public": False, "file_size_limit": LIMIT, "allowed_mime_types": sorted(set(MIMES.values()) | {"application/json"})}).encode(), "application/json")
            if code not in (200, 201):
                raise RuntimeError("Private bucket creation rejected: HTTP %d" % code)
            code, data = self.request("GET", "/bucket/" + BUCKET)
        if code != 200:
            raise RuntimeError("Unable to verify private bucket: HTTP %d" % code)
        config = json.loads(data)
        if config.get("id") != BUCKET or config.get("public") is not False:
            raise RuntimeError("Refusing to archive originals to an unverified/public bucket")
        allowed = config.get("allowed_mime_types")
        if allowed is not None and not (set(MIMES.values()) | {"application/json"}).issubset(allowed):
            raise RuntimeError("Existing bucket MIME configuration differs; do not change automatically")
        if config.get("file_size_limit") is not None and int(config["file_size_limit"]) < LIMIT:
            raise RuntimeError("Existing bucket size limit differs; do not change automatically")
    def put_verified(self, path, data, mime):
        escaped = urllib.parse.quote(BUCKET + "/" + path, safe="/")
        # No upsert: existing content-addressed files must be byte-identical.
        code, existing = self.request("GET", "/object/authenticated/" + escaped)
        if code == 200:
            if sha(existing) != sha(data):
                raise RuntimeError("Existing object differs: " + path)
            return "already_verified"
        if code != 404:
            raise RuntimeError("Object lookup rejected: HTTP %d" % code)
        code, _ = self.request("POST", "/object/" + escaped, data, mime)
        if code not in (200, 201, 409):
            raise RuntimeError("Upload rejected: HTTP %d for %s" % (code, path))
        code, fetched = self.request("GET", "/object/authenticated/" + escaped)
        if code != 200 or sha(fetched) != sha(data) or len(fetched) != len(data):
            raise RuntimeError("Read-back verification failed: " + path)
        return "uploaded_verified"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--archive-dir", type=pathlib.Path, required=True, help="Existing extracted GitHub Actions artifact directory")
    parser.add_argument("--report-dir", type=pathlib.Path, required=True)
    parser.add_argument("--upload", action="store_true", help="Explicitly enable private Storage writes")
    args = parser.parse_args()
    args.report_dir.mkdir(parents=True, exist_ok=True)
    inventory, payload = make_inventory(args.archive_dir)
    manifest = json.dumps(inventory, ensure_ascii=False, sort_keys=True, indent=2).encode() + b"\n"
    (args.report_dir / "inventory.json").write_bytes(manifest)
    results, failures = {}, {}
    if args.upload:
        client = Storage()
        client.bucket()
        def job(item):
            path, data = item
            return client.put_verified(path, data, MIMES[pathlib.PurePosixPath(path).suffix])
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
            pending = {executor.submit(job, item): item[0] for item in payload.items()}
            for future in concurrent.futures.as_completed(pending):
                path = pending[future]
                try:
                    results[path] = future.result()
                except Exception as error:
                    failures[path] = str(error)[:250]
        if not failures and len(results) == len(payload):
            path = "manifests/iruditegia-008ab-" + sha(manifest) + ".json"
            try:
                client.put_verified(path, manifest, "application/json")
                inventory["stored_manifest"] = path
            except Exception as error:
                failures[path] = str(error)[:250]
    summary = {"mode": "upload" if args.upload else "dry_run", "source_records": inventory["source_records"], "unique_objects": len(payload), "unique_bytes": inventory["unique_bytes"], "uploaded_verified": sum(x == "uploaded_verified" for x in results.values()), "already_verified": sum(x == "already_verified" for x in results.values()), "verified_storage_objects": len(results), "stored_manifest": inventory.get("stored_manifest"), "failures": failures}
    (args.report_dir / "result.json").write_text(json.dumps(summary, indent=2) + "\n")
    print(json.dumps({k: v for k, v in summary.items() if k != "failures"}))
    if failures:
        raise RuntimeError("Some objects failed; see report. Do not remove any local resources.")

if __name__ == "__main__":
    main()
