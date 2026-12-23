from playwright.sync_api import sync_playwright
import json,os,pathlib,re,time
cases=json.load(open('tests/cases.json'))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':720,'height':402})
 p.on('pageerror',lambda e:print('ERR',e,flush=True))
 p.goto(pathlib.Path('ElementHeist.html').resolve().as_uri());p.set_default_timeout(55000)
 def click(s):
  p.get_by_role('button',name=s,exact=True).first.click()
 def start(s):
  p.get_by_role('button',name=re.compile('^'+s)).first.click()
 def state():return json.loads(p.evaluate('localStorage.vice2||"{}"'))
 try:
  click('Start mission　 →')
  for i,c in enumerate(cases):
   if i==1:click('Cases');click(c[1]+' · '+c[2])
   start('Track ')
   if i:click('Exit')
   for k in [3,5]:
    click('Map');click('Fast travel');click('Enter '+c[k]);p.locator('article').get_by_role('button',name='Hint',exact=True).click()
    start('Reveal');click('Unlock')
    p.get_by_role('button',name=re.compile('^F[0-9]+ · '+re.escape(c[k+1])+'$')).first.click()
    click('Collect '+c[k+1])
    if k==3:
     click('Seal in box');click('Exit')
    else:
     click('Solve '+c[1]);click(c[7])
   if i==0:
    click('Accept briefing');click('Back to cases');click('×');click('Hint')
   else:click('Next mission')
   st=state()
   assert i in st['done'] and not st['bag'],st
   print(time.strftime('%X'),i+1,c[1],st['pts'],st['rank'],flush=True)
  print('PASS',state())
 except Exception:
  print(p.locator('body').inner_text()[-700:]);p.screenshot(path='/tmp/campaign-fail.jpg');raise
