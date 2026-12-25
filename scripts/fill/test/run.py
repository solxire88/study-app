#!/usr/bin/env python3
"""Pty test of `npm run fill` with a fake agent. Usage: python3 scripts/fill/test/run.py"""
import os, pty, re, select, shutil, struct, subprocess, sys, tempfile, time, fcntl, termios, json

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
FAKE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fake-agent.mjs")
fails = []

def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond: fails.append(name)

def clone():
    d = tempfile.mkdtemp(prefix="fill-test-")
    files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=REPO, capture_output=True, text=True).stdout.split("\n")
    for f in files:
        if not f or f.startswith("docs/") or not os.path.isfile(os.path.join(REPO, f)): continue
        dst = os.path.join(d, f); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(os.path.join(REPO, f), dst)
    os.symlink(os.path.join(REPO, "node_modules"), os.path.join(d, "node_modules"))
    subprocess.run(["git", "init", "-q"], cwd=d)
    return d

class Tui:
    def __init__(self, cwd, rows=34, cols=110):
        self.buf = b""
        self.pid, self.fd = pty.fork()
        if self.pid == 0:
            os.chdir(cwd); os.execvp("node", ["node", "scripts/fill-tui.mjs"])
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))
    def pump(self, sec):
        end = time.time() + sec
        while time.time() < end:
            r, _, _ = select.select([self.fd], [], [], 0.1)
            if r:
                try: self.buf += os.read(self.fd, 65536)
                except OSError: return
    def send(self, k, wait=0.6): os.write(self.fd, k.encode()); self.pump(wait)
    def screen(self):
        f = self.buf.decode(errors="ignore").split("\x1b[H")[-1]
        return re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", f)
    def wait_for(self, text, sec=20):
        end = time.time() + sec
        while time.time() < end:
            if text in self.screen(): return True
            self.pump(0.3)
        return False
    def quit(self):
        self.send("q", 0.4)
        try: os.waitpid(self.pid, os.WNOHANG)
        except OSError: pass

# ---- Scenario 1: setup form on a fresh clone that still has the sample module
d = clone()
t = Tui(d); t.pump(1.5)
check("starts on Setup", "Set up your module" in t.screen())
t.send("\r", 0.4); check("title input opens", "Module title:" in t.screen())
for ch in "Test module": t.send(ch, 0.02)
t.send("\r", 0.4)
for _ in range(6): t.send("\x1b[B", 0.1)
t.send("\r", 0.5)
check("asks to type reset", "example course" in t.screen() and "reset" in t.screen())
t.send("\r", 0.4); check("empty answer cancels", "Cancelled" in t.screen())
t.send("\r", 0.5)
for ch in "reset": t.send(ch, 0.02)
t.send("\r", 6)
check("moves to Files after setup", "Your course files" in t.screen())
settings = json.load(open(os.path.join(d, ".claude", "module.settings.json")))
check("settings title saved", settings.get("title") == "Test module")
check("sample removed", not os.path.exists(os.path.join(d, "components", "interactive", "samples")))
t.quit()

# ---- Scenario 2: whole flow with the fake agent
s = json.load(open(os.path.join(d, ".claude", "module.settings.json")))
s["agent"] = {"command": f"node {FAKE} {{prompt}}", "timeoutMin": 2}
json.dump(s, open(os.path.join(d, ".claude", "module.settings.json"), "w"))
os.makedirs(os.path.join(d, "sources", "inbox"), exist_ok=True)
src = tempfile.mkdtemp(); open(os.path.join(src, "my lecture.txt"), "w").write("lecture one")
t = Tui(d); t.pump(1.5)
check("starts on Files", "Your course files" in t.screen())
t.send(f"\x1b[200~'{src}/my lecture.txt'\x1b[201~", 0.8)
check("paste copies a file with a space in its name", os.path.exists(os.path.join(d, "sources", "inbox", "my lecture.txt")))
t.pump(2.5); check("file listed", "my lecture.txt" in t.screen())
import zipfile, shutil
if shutil.which("unzip"):
    zp = os.path.join(src, "Course Pack.zip")
    with zipfile.ZipFile(zp, "w") as z: z.writestr("Pack/zip lecture.txt", "lecture in a zip")
    t.send(f"\x1b[200~'{zp}'\x1b[201~", 0.8); t.pump(4)
    check("zip unpacked into a folder", os.path.exists(os.path.join(d, "sources", "inbox", "Course Pack", "Pack", "zip lecture.txt")))
    check("zip archived out of the way", os.path.exists(os.path.join(d, "sources", "inbox", ".archives", "Course Pack.zip")))
    check("file listed with its zip", "from Course Pack.zip" in t.screen())
t.send("\r", 0.5); check("consent box shown", "How the agent works" in t.screen())
t.send("y", 0.3); check("intake leads to Plan", t.wait_for("Plan ready for your review"))
check("plan shows chapter sentence", "Has lecture" in t.screen() and "guessed" in t.screen())
t.send("r", 0.3); check("rename input", "Title for chapter1" in t.screen())
for _ in range(13): t.send("\x7f", 0.01)
for ch in "Intro": t.send(ch, 0.02)
t.send("\r", 1.5); check("rename applied", "Intro" in t.screen())
t.send("\r", 1.0); check("approve goes to Build", "Writing your module" in t.screen())
t.send("\r", 0.5)
check("build finishes with a failed cell", t.wait_for("Finished with 1 failed", 40))
scr = t.screen(); check("grid shows done and failed words", "done" in scr and "failed" in scr)
check("consent remembered (no second box)", "How the agent works" not in scr)
check("chapter created in config", "chapter1" in open(os.path.join(d, "content", "module.config.ts")).read())
t.send("\x1b[C", 0.5); check("right arrow goes to Review", "Run the review" in t.screen())
t.send("\r", 0.5); check("review lists problems", t.wait_for("2 problems", 15) and "answer key is wrong" in t.screen())
t.send("\r", 0.5); check("fix all then re-review clean", t.wait_for("No problems found", 30))
t.send("\r", 0.8); check("Finish goes to Done", "Look at it" in t.screen())
check("fix wrote cards.json", "c-1" in open(os.path.join(d, "content", "chapters", "chapter1", "cards.json")).read())
t.send("?", 0.4); check("help opens", "Help" in t.screen())
t.send("x", 0.3)
t.quit()
check("lock released", not os.path.exists(os.path.join(d, ".fill-logs", "lock")))
shutil.rmtree(d, ignore_errors=True); shutil.rmtree(src, ignore_errors=True)

# ---- Scenario 3: the browser version (npm run web), driven through its HTTP API
import urllib.request, urllib.error, urllib.parse, signal
d = clone()
s = json.load(open(os.path.join(REPO, ".claude", "module.settings.json"))) if os.path.exists(os.path.join(REPO, ".claude", "module.settings.json")) else {}
proc = subprocess.Popen(["node", "scripts/fill-tui.mjs", "--web", "--no-open", "--port", "0"], cwd=d, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
link = ""
for _ in range(50):
    line = proc.stdout.readline()
    m = re.search(r"http://127\.0\.0\.1:(\d+)/\?t=(\w+)", line)
    if m: link = m.group(0); port, tok = m.group(1), m.group(2); break
check("web server prints a tokenised link", bool(link))
base = f"http://127.0.0.1:{port}"
def call(path, data=None, token=tok, headers=None, method=None):
    h = {"x-fill-token": token} if token else {}
    h.update(headers or {})
    body = None if data is None else (data if isinstance(data, bytes) else json.dumps(data).encode())
    req = urllib.request.Request(base + path, data=body, headers=h, method=method)
    try:
        with urllib.request.urlopen(req) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
def state(): return json.loads(call("/api/state")[1])
def action(name, **kw): return call("/api/action", {"name": name, **kw})
def wait(pred, sec=40):
    end = time.time() + sec
    while time.time() < end:
        if pred(state()): return True
        time.sleep(0.3)
    return False
check("web: no token is refused", call("/api/state", token="")[0] == 403)
check("web: wrong host is refused", call("/api/state", headers={"Host": "evil.example"})[0] == 403)
check("web: foreign origin is refused", call("/api/state", headers={"Origin": "http://evil.example"})[0] == 403)
check("web: page script and styles are served", call("/assets/web.js", token="")[0] == 200 and call("/assets/web.css", token="")[0] == 200)
check("web: logo and fonts are served", call("/assets/lockup.svg", token="")[0] == 200 and call("/assets/Literata-VF.woff2", token="")[0] == 200)
check("web: unlisted assets and traversal are refused", call("/assets/web.mjs", token="")[0] == 404 and call("/assets/..%2Fweb.mjs", token="")[0] == 404)
check("web: assets still refuse a wrong host", call("/assets/lockup.svg", token="", headers={"Host": "evil.example"})[0] == 403)
check("web: page served with the token", call("/")[0] == 200)
check("web: starts on Setup", state()["step"] == 0)
action("setup", form={"title": "Web module", "lang": "en", "accent": "", "widgets": "where useful", "agent": "claude"})
time.sleep(0.5); check("web: sample needs the reset confirmation", state()["step"] == 0 and "reset" in state()["msg"])
action("setup", form={"title": "Web module", "lang": "en", "accent": "", "widgets": "where useful", "agent": "claude", "model": "opus"}, confirmReset=True)
check("web: setup moves to Files", wait(lambda x: x["step"] == 1, 20))
check("web: first-run checks are listed", {c["id"] for c in state()["preflight"]} >= {"node", "deps", "write", "agent"})
check("web: build estimate is in the snapshot", "pieces" in state()["estimate"] and "guess" in state()["estimate"])
action("trial", only="nope"); time.sleep(0.3)
check("web: trial for an unknown chapter is refused", "not available" in state()["msg"])
check("web: model is saved with the agent", json.load(open(os.path.join(d, ".claude", "module.settings.json")))["agent"].get("model") == "opus")
st_ = json.load(open(os.path.join(d, ".claude", "module.settings.json")))
st_["agent"] = {"command": f"node {FAKE} {{prompt}}", "timeoutMin": 2}
json.dump(st_, open(os.path.join(d, ".claude", "module.settings.json"), "w"))
check("web: upload refuses a path outside the inbox", call("/api/upload?name=" + urllib.parse.quote("../../evil.txt"), b"x")[0] == 400)
check("web: upload accepts a file with a space and a folder", call("/api/upload?name=" + urllib.parse.quote("my dir/my lecture.txt"), b"lecture one")[0] == 200 and os.path.exists(os.path.join(d, "sources", "inbox", "my dir", "my lecture.txt")))
_dup = call("/api/upload?name=" + urllib.parse.quote("my dir/my lecture.txt"), b"again")
check("web: a duplicate upload reports it was renamed", _dup[0] == 200 and json.loads(_dup[1]).get("renamed") is True and "(2)" in json.loads(_dup[1]).get("saved", ""))
call("/api/action", {"name": "removefile", "file": "my dir/my lecture (2).txt"})
_js = open(os.path.join(REPO, "scripts", "fill", "assets", "web.js")).read()
_html = open(os.path.join(REPO, "scripts", "fill", "web.html")).read()
check("web page: Keys button toggles the help", "local.help = !local.help" in _js)
check("web page: Enter does not run the main action from anywhere", 'act("primary")' not in _js.split('addEventListener("keydown"')[1])
check("web page: help button has no label that differs from its text", 'id="helpbtn"' in _html and 'aria-label="Keyboard help"' not in _html)
check("web page: no piece wording left", "pieces to write" not in _js and "Hide pieces" not in _js and "piece" not in _js.replace("pieces", "").replace("S.estimate.pieces", ""))
check("web: uploaded file is listed", wait(lambda x: any("my lecture.txt" in f["name"] for f in x["inbox"]), 10))
action("removefile", file="my dir/my lecture.txt"); time.sleep(0.5)
check("web: remove moves a file to the trash", not any("my lecture.txt" in f["name"] for f in state()["inbox"]) and not os.path.exists(os.path.join(d, "sources", "inbox", "my dir", "my lecture.txt")))
action("restorefile", file="my dir/my lecture.txt"); time.sleep(0.5)
check("web: undo brings the file back", any("my lecture.txt" in f["name"] for f in state()["inbox"]))
check("web: trash is not listed as a course file", not any(".trash" in f["name"] for f in state()["inbox"]))
check("web: cost line and agent info are in the snapshot", "agent account" in state()["costLine"] and state()["agent"]["bin"] and state()["primaryAgent"] is True)
open(os.path.join(d, ".fake-auth"), "w").write("x")
action("primary"); time.sleep(0.5)
check("web: agent needs consent first", state()["confirm"] is not None and state()["busy"] is False)
cf = state()["confirm"]
check("web: consent has a title, plain text and the exact command", bool(cf["title"]) and len(cf["paras"]) >= 1 and "fake-agent" in cf["command"])
action("confirm", yes=True)
check("web: a sign-in failure is detected and named", wait(lambda x: x["auth"] is not None and not x["busy"], 30))
check("web: that failure is flagged as a problem", state()["problem"] is True)
os.remove(os.path.join(d, ".fake-auth"))
action("tryagain"); time.sleep(0.5)
check("web: try again clears the sign-in flag and runs the task", wait(lambda x: x["auth"] is None, 10))
check("web: intake leads to Plan", wait(lambda x: x["step"] == 2 and x["plan"] is not None, 30))
pl = state()["plan"]
check("web: plan lists source files per chapter", any(f.endswith("my lecture.txt") for f in pl["chapters"][0]["files"]))
check("web: plan estimate is in the snapshot", state()["planEstimate"]["pages"] >= 1 and bool(state()["planEstimate"]["time"]))
check("web: Approve button shows the warning count", "1 warning" in state()["primary"])
action("plan", op="rename", slug="chapter1", title="Intro"); time.sleep(0.4)
check("web: rename applied", state()["plan"]["chapters"][0]["title"] == "Intro")
planp = os.path.join(d, "sources", "PLAN.md")
orig = open(planp).read()
row = next(l for l in orig.split("\n") if "chapter1" in l and l.strip().startswith("|"))
open(planp, "w").write(orig.replace(row, row + "\n" + row.replace("chapter1", "chapter2")))
time.sleep(0.4); action("plan", op="rename", slug="chapter1", title="Intro"); time.sleep(0.4)
before = [c["slug"] for c in state()["plan"]["chapters"]]
action("plan", op="move", slug=before[0], dir="down"); time.sleep(0.4)
after = [c["slug"] for c in state()["plan"]["chapters"]]
check("web: plan move swaps two chapters", len(before) == 2 and after == before[::-1])
action("plan", op="undo"); time.sleep(0.4)
check("web: plan undo restores the order", [c["slug"] for c in state()["plan"]["chapters"]] == before)
open(planp, "w").write(orig); time.sleep(0.4); action("plan", op="rename", slug="chapter1", title="Intro"); time.sleep(0.4)
action("primary"); time.sleep(0.4)
check("web: approve goes to Build", state()["step"] == 3 and state()["plan"]["status"] == "approved")
action("primary")
check("web: build finishes with a failed piece", wait(lambda x: not x["buildRunning"] and x["progress"]["failed"] == 1 and x["checks"].get("validate") is not None, 60))
check("web: consent remembered", state()["confirm"] is None)
action("go", step=4); action("primary")
check("web: review lists problems", wait(lambda x: x["review"] and len(x["review"]) == 2, 30))
action("primary")
check("web: fix all then re-review clean", wait(lambda x: x["review"] == [] and not x["busy"], 40))
check("web: unknown action refused", action("rm -rf")[0] == 400)
proc.send_signal(signal.SIGTERM); proc.wait(10)
check("web: lock released", not os.path.exists(os.path.join(d, ".fill-logs", "lock")))
shutil.rmtree(d, ignore_errors=True)
print("\n%d failed" % len(fails)); sys.exit(1 if fails else 0)
