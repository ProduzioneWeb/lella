"""Read-only Browser Use observer. CDP URL arrives on stdin, never in process arguments."""
import asyncio, json, os, sys
os.environ['ANONYMIZED_TELEMETRY']='false'
os.environ['DO_NOT_TRACK']='1'
os.environ['BROWSER_USE_LOGGING_LEVEL']='critical'
from browser_use import BrowserSession

async def main():
    request=json.loads(sys.stdin.readline())
    session=BrowserSession(cdp_url=request['cdpUrl'], keep_alive=True,
        enable_default_extensions=False, captcha_solver=False, auto_download_pdfs=False,
        highlight_elements=False, dom_highlight_elements=False)
    try:
        await session.start()
        state=await session.get_browser_state_summary(include_screenshot=False, cached=False)
        if state.url != request['url']:
            raise RuntimeError('Browser Use observed a different tab')
        print(json.dumps({'url':state.url,'text':state.dom_state.llm_representation()[:16000]}))
    finally:
        await session.stop()

if __name__=='__main__':
    asyncio.run(main())
