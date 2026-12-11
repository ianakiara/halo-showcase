# Gap 5(b) A100 result (netoffb.py b1679927, result zip ea4f9337)

Pre-set verdict: **FAIL** (`receipt/compare.json` pass=false, `receipt/receipt.json` "FAIL: offline differs from online").

Cause: the kit's compare byte-compared the whole `margins/` tree, and that includes each run's margin receipt JSON. The two
receipts differ only in three run-metadata fields:
- `file.wall_seconds` dev 65.74 vs 66.63, screen 123.39 vs 124.57;
- `file.s_per_look` dev 0.043 vs 0.0436, screen 0.0459 vs 0.0463;
- `pose_dir`: each run's own work path.

Everything else is equal byte for byte: frames (8804 files), pose (24), windows (2), the margin data (2 jsonl), rule_apply.

Network evidence:
- Positive control outside the namespace (plant.py reach): dns_getaddrinfo, tcp_hostname, tcp_ip_literal and hf_hub_download all REACHED.
- Inside `unshare -n`: new net namespace, only `lo` (state DOWN). Plants before and after the stages: all four failed
  (gaierror, gaierror, OSError, LocalEntryNotFoundError). Stages rc=0.

Post-hoc (NOT pre-set): the two receipts compared with those three fields removed are equal
(`posthoc_compare_excluding_run_metadata.json`, pass=true). Whether that can stand, or the compare must be fixed and
the chain rerun, is QL's call.

Scope of the claim, unchanged: decode, pose and scoring stages, run without any network; the pose-model fetch (pin.py)
ran before, online.

## Run 2 (QL 18:24:35Z: fix the compare, rerun once on the warm VM, report both)

Driver netoffb.py 2cc52ac9 (declared COMPARED = frames, pose, windows, margin data margins_*.jsonl, the whole
rule_apply.json non-empty; margin receipts' run metadata excluded, reason in code). STAGE=rerun on the same warm A100,
reusing run 1's checkout, venv, data and online RUN after re-checking them (inputs sha256, HEAD a5fa56ba, scripts
SHA256SUMS rc 0, eval_command, plant/stage drivers byte-equal, clips sha256 == run 1's). Result zip
result_netoffb_r2.zip sha256 5f6bb211fc5e6f1f6a02cbf56a55c8c2768f68c8bd622154804de6daace2cba2 (holds run 1's receipt too).

Verdict: **PASS: offline == online (declared set)**.
- frames 8804 == 8804, pose 24 == 24, windows 2 files, margin data 2 files, rule_apply.json 10 keys: all equal byte for byte.
- Info only (not compared): the two margin receipts differ in .file.s_per_look, .file.wall_seconds, .pose_dir, as in run 1.
- Positive control outside the namespace: dns_getaddrinfo, tcp_hostname, tcp_ip_literal, hf_hub_download all REACHED.
- Inside `unshare -n`: only `lo` (state DOWN); the four plants failed before and after the stages; stages rc 0, 1165 s.

Both runs: run 1 FAIL as pre-set (compare scope), run 2 PASS with the declared set; the data outputs were equal in both.
