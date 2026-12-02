"""Narrow JSON/stdin bridge to pinned upstream Phone Harness. No arbitrary code."""
import sys, json, subprocess, base64, os, tempfile, pathlib, re
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'vendor' / 'phone-harness'))
os.environ['PH_AGENT_WORKSPACE']=str(pathlib.Path(__file__).resolve().parents[1] / 'vendor' / 'phone-harness')
from phone_harness.android import Android

def main():
    request=json.load(sys.stdin)
    link=request['link']; host=link['host']; port=link['port']; code=link['code']
    if not re.fullmatch(r'[a-zA-Z0-9.-]+',host) or not isinstance(port,int) or not 1<=port<=65535 or not re.fullmatch(r'[a-zA-Z0-9_-]+',code): raise ValueError()
    serial=f'{host}:{port}'
    def adb(*args, binary=False, timeout=30):
        p=subprocess.run(['adb',*args],capture_output=True,timeout=timeout)
        if p.returncode: raise RuntimeError()
        return p.stdout if binary else p.stdout.decode(errors='replace')
    # Pin every operation to this account's server-issued device. Never discover local phones.
    adb('connect',serial)
    adb('-s',serial,'shell','unlock',code)
    class PinnedAndroid(Android):
        def _resolve(self): return serial
        def _adb(self,*args,binary=False,timeout=30): return adb('-s',serial,*args,binary=binary,timeout=timeout)
    allowed={'screen.bounds','screen.capture','input.tap','input.scroll','input.keys','input.text'}
    if request['op'] not in allowed: raise ValueError()
    result=PinnedAndroid(serial).send(request['op'],**request.get('kw',{}))
    if request['op']=='screen.capture':
        path,bounds=result
        try: result={'png_b64':base64.b64encode(pathlib.Path(path).read_bytes()).decode(),'bounds':bounds}
        finally: os.unlink(path)
    print(json.dumps({'result':result}))
try: main()
except Exception: print(json.dumps({'error':'Android operation failed'})); sys.exit(1)
