`flow-check.invalid.*.pem` — a throw-away self-signed certificate for the reserved, never-resolvable
name `flow-check.invalid`, used only by `forwarder.test.ts` to prove the proxy check's TLS goes through the
proxy tunnel. It is trusted nowhere; it is not a secret.

`concat-a.mp4` / `concat-b.mp4`: synthetic FFmpeg testsrc/color + sine audio, 1s/2s at 160×90/10fps,
H.264/AAC; created in this project for encoded-packet identity and timestamp regression tests. No third-party footage.
