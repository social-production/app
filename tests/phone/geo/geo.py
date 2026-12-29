"""Does a geo: link do anything in the phone's browser, with and without a map app? And an intent: one with a fallback?"""
import json, os, subprocess, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
AT = '-37.8183,144.9671'
MAPS = 'com.google.android.apps.maps'
BACK = 'https%3A%2F%2Fwww.google.com%2Fmaps%2Fdir%2F%3Fapi%3D1%26destination%3D-37.8183%2C144.9671'
LINKS = {'geo': f'geo:{AT}?q={AT}(Flinders)', 'intent': f'intent:{AT}?q={AT}(Flinders)#Intent;scheme=geo;S.browser_fallback_url={BACK};end'}
class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        href = LINKS.get(self.path.strip('/'), '#')
        body = f'<!doctype html><meta name=viewport content="width=device-width"><title>{self.path}</title><a target=_blank rel="noopener noreferrer" style="position:fixed;inset:0;background:#9cf;font:40px sans-serif" onclick="document.title=\'tapped\'" href="{href}">{self.path}</a>'.encode()
        self.send_response(200); self.send_header('content-type', 'text/html'); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass
threading.Thread(target=ThreadingHTTPServer(('0.0.0.0', 8000), Page).serve_forever, daemon=True).start()
def adb(*a, t=60):
    return subprocess.run(['adb', *a], capture_output=True, timeout=t).stdout
def sh(*a): return adb('shell', *a).decode(errors='replace').strip()
adb('root'); time.sleep(4); adb('wait-for-device')
open('c', 'w').write('chrome --disable-fre --no-default-browser-check --no-first-run --remote-allow-origins=*')
adb('push', 'c', '/data/local/tmp/chrome-command-line'); sh('am', 'set-debug-app', '--persistent', 'com.android.chrome')
print('chrome', sh('dumpsys', 'package', 'com.android.chrome', '|', 'grep', 'versionName'))
def go(name):
    sh('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', f'http://10.0.2.2:8000/{name}', 'com.android.chrome'); time.sleep(14)
# Chrome's own question about notifications covers the page the first time.
sh('pm', 'grant', 'com.android.chrome', 'android.permission.POST_NOTIFICATIONS')
go('warm'); sh('input', 'tap', '591', '1742'); time.sleep(3)
def tabs():
    adb('forward', 'tcp:9222', 'localabstract:chrome_devtools_remote')
    try: return [(t['title'], t['url'][:110]) for t in json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=5)) if t['type'] == 'page']
    except Exception as e: return repr(e)
for maps in ('with', 'without'):
    print(sh('pm', *(['enable'] if maps == 'with' else ['disable-user', '--user', '0']), MAPS))
    print(maps, 'handlers of geo:', sh('cmd', 'package', 'query-activities', '--brief', '-a', 'android.intent.action.VIEW', '-d', 'geo:0,0'))
    for name in ('intent', 'geo'):
        sh('am', 'force-stop', MAPS); sh('input', 'keyevent', 'KEYCODE_HOME'); time.sleep(2)
        go(name)
        adb('exec-out', 'true'); open(f'{OUT}/{maps}-{name}-0.png', 'wb').write(adb('exec-out', 'screencap', '-p'))
        before = tabs()
        if 'Remote' in str(before): go(name); before = tabs()
        sh('input', 'tap', '540', '1200'); time.sleep(10)
        open(f'{OUT}/{maps}-{name}-1.png', 'wb').write(adb('exec-out', 'screencap', '-p'))
        front = [l.strip() for l in sh('dumpsys', 'activity', 'activities').splitlines() if 'topResumedActivity' in l][:1]
        print('RESULT', maps, 'maps |', name, '| before', before, '| after', tabs(), '| front', front, flush=True)
sh('pm', 'enable', MAPS)
