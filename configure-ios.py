"""Run after firebase login:add or pass an Apple Firebase plist path."""
import json
import plistlib
import subprocess
import sys
import tempfile
from pathlib import Path

project = "reading-app-e84df"
bundle = "cloud.gutentag.readingapp"
root = Path(__file__).resolve().parent / "ios/App"

def fetch():
    base = ["firebase", "--project", project, "--non-interactive"]
    apps = json.loads(subprocess.check_output(base + ["apps:list", "IOS", "--json"]))["result"]
    app, = [a for a in apps if a.get("namespace") == bundle or a.get("bundleId") == bundle or a.get("displayName") == "Reading App iOS"]
    with tempfile.TemporaryDirectory() as folder:
        dest = Path(folder) / "GoogleService-Info.plist"
        subprocess.run(base + ["apps:sdkconfig", "IOS", app["appId"], "-o", str(dest)], check=True)
        return dest.read_bytes()

raw = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else fetch()
config = plistlib.loads(raw)
if config["PROJECT_ID"] != project or config["BUNDLE_ID"] != bundle:
    sys.exit("Wrong Firebase project or bundle ID")
scheme = config["REVERSED_CLIENT_ID"]
if scheme != ".".join(reversed(config["CLIENT_ID"].split("."))):
    sys.exit("Mismatched Google URL scheme")
info = root / "App/Info.plist"
settings = plistlib.loads(info.read_bytes())
types = settings.setdefault("CFBundleURLTypes", [])
if not any(scheme in item.get("CFBundleURLSchemes", []) for item in types):
    types.append({"CFBundleURLSchemes":[scheme],"CFBundleTypeRole":"Editor"})
pbx = root / "App.xcodeproj/project.pbxproj"
text = pbx.read_text()
if "GoogleService-Info.plist in Resources" not in text:
    lines = []
    for line in text.splitlines(True):
        lines.append(line)
        if "50B271D11FEDC1A000F3C39B" in line or "50B271D01FEDC1A000F3C39B" in line:
            lines.append(line.replace("50B271D","60B271D").replace("public","GoogleService-Info.plist").replace("lastKnownFileType = folder","lastKnownFileType = text.plist.xml"))
    text = "".join(lines)
    if text.count("GoogleService-Info.plist in Resources") != 2:
        sys.exit("Check the Xcode resources section")
    pbx.write_text(text)
info.write_bytes(plistlib.dumps(settings,sort_keys=False))
(root / "App/GoogleService-Info.plist").write_bytes(raw)
print("Configured Google sign-in for",bundle)
