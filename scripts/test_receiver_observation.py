import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread

from observe_receiver import PURPOSE, REQUESTER, SUBJECT, check, get_json


class ReceiverTest(unittest.TestCase):
    def test_observation_uses_direct_response(self):
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(302 if self.path == "/original" else 200)
                self.send_header("Location", "/replacement")
                self.end_headers()
                self.wfile.write(b"{}")

            def log_message(self, *args):
                pass

        with HTTPServer(("127.0.0.1", 0), Handler) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                self.assertEqual(get_json(server.server_port, "/original"), (302, {}))
            finally:
                server.shutdown()
                worker.join()

    def test_grant_and_revoke(self):
        for action in ["grant", "revoke"]:
            with self.subTest(action=action):
                grant = action == "grant"
                receipt = {
                    "action": action,
                    "subject": SUBJECT,
                    "purpose": PURPOSE,
                    "consent": {PURPOSE: grant},
                    "revision": "mutation-id",
                }
                policy = (200, {"result": {"id": "authz.rego", "raw": "branch policy"}})
                row = {PURPOSE: grant, "_revisions": {PURPOSE: "mutation-id"}}
                consent = (200, {"result": row})
                read = (
                    (
                        200,
                        {
                            "patient": {"id": SUBJECT},
                            "subject": SUBJECT,
                            "requester_jurisdiction": REQUESTER,
                        },
                    )
                    if grant
                    else (403, {"error": "policy_denied", "reason": "consent_required"})
                )

                def missing(r=receipt, p=policy, c=consent, g=read):
                    return check(action, r, p, c, g, b"branch policy")

                self.assertEqual(missing(), [])
                self.assertIn(
                    "policy_bytes",
                    missing(p=(200, {"result": {"id": "authz.rego", "raw": "older"}})),
                )
                self.assertIn("requested_mutation", missing(r={**receipt, "purpose": "treatment"}))
                self.assertIn(
                    "revision",
                    missing(
                        c=(200, {"result": {PURPOSE: grant, "_revisions": {PURPOSE: "older"}}})
                    ),
                )
                self.assertIn("revision", missing(r={**receipt, "revision": ""}))
                self.assertIn(
                    "consent_value", missing(c=(200, {"result": {**row, PURPOSE: int(grant)}}))
                )
                self.assertIn(
                    "consent_value", missing(c=(200, {"result": {**row, PURPOSE: not grant}}))
                )
                if grant:
                    self.assertIn("granted_read", missing(g=(200, {"patient": {"id": SUBJECT}})))
                else:
                    self.assertIn(
                        "consent_denial",
                        missing(g=(403, {"error": "policy_denied", "reason": "residency_denied"})),
                    )


if __name__ == "__main__":
    unittest.main()
