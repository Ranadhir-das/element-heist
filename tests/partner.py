from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 def click(p,s):
  print(s,flush=True);p.get_by_role('button',name=s,exact=True).first.click()
 pages=[];packets=[]
 for i in range(2):
  p=b.new_page(viewport={'width':670,'height':394});p.set_default_timeout(60000)
  p.on('pageerror',lambda e:print('ERR',e,flush=True))
  p.on('websocket',lambda ws:ws.on('framereceived',lambda frame:packets.append(len(frame)) if '"pcm"' in frame else None))
  p.goto('http://localhost:8787')
  click(p,'Start mission　 →');click(p,'Track Carbon');click(p,'•••');click(p,'Multi')
  for f,v in zip(['Room code','Private PIN','wss://your-relay'],['9423','562931','ws://localhost:8787']):p.get_by_placeholder(f).fill(v)
  click(p,'Join / Create');pages.append(p)
 a,c=pages
 click(a,'On my way');c.get_by_text('On my way!').first.wait_for()
 click(a,'Talk • mic on');click(a,'Stream game');click(c,'Watch stream');click(c,'×');click(a,'×')
 click(a,'Enter C');a.locator('input').fill('6');click(a,'Unlock');click(a,'F1 · CO₂');click(a,'Collect CO₂')
 c.get_by_text('C • F1',exact=True).wait_for()
 print('Cross-room OK',flush=True)
 print('stream width',c.locator('img.feed').evaluate('el=>el.naturalWidth'),len(packets),'audio packets',flush=True)
 assert packets and c.locator('img.feed').evaluate('el=>el.naturalWidth')==384
 click(a,'Seal in box')
 click(c,'Map');click(c,'H');click(c,'Fast travel');click(c,'Enter H');c.locator('input').fill('1');click(c,'Unlock');click(c,'F1 · H₂O');click(c,'Collect H₂O');click(c,'Seal in box')
 click(a,'Exit');click(c,'Exit');click(c,'Map');click(c,'C');click(c,'Fast travel')
 for p in pages:
  click(p,'Team lab');click(p,'Carbonic acid');click(p,'Next mission')
  state=json.loads(p.evaluate('localStorage.vice2'))
  assert state['pts']==100 and state['team']==[0]
 print('Pair mission PASSED')
