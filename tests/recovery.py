from playwright.sync_api import sync_playwright
import json,os,pathlib,re,time
cases=json.load(open('tests/cases.json'))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':750,'height':410})
 p.on('pageerror',lambda e:print('ERR',e,flush=True))
 p.add_init_script("localStorage.vice2=JSON.stringify({pts:200,count:1,briefed:true})")
 p.goto(pathlib.Path('ElementHeist.html').resolve().as_uri());p.set_default_timeout(55000)
 def click(s):p.get_by_role('button',name=s,exact=True).first.click()
 def goto(symbol,sample):
  click('Map');click('Fast travel');click('Enter '+symbol);p.locator('article').get_by_role('button',name='Hint',exact=True).click();click('Reveal • −10');click('Unlock')
  pattern='^F[0-9]+ · '+re.escape(sample)+'$' if sample else '^F1 · '
  p.get_by_role('button',name=re.compile(pattern)).first.click()
 try:
  click('Start mission　 →')
  for j,i in enumerate([0,1,4,5,6,8,11,13]):
   r=cases[i];click('Spy recovery +150');p.locator('article').get_by_role('button',name=re.compile(' • F1$')).nth(j).click();click('Track recovery')
   if j:click('Exit')
   goto(r[3],None);click('Recover '+r[6]);click('Seal in box');click('Exit')
   goto(r[5],r[6]);click('Restore '+r[6]);click('Resume case')
   state=json.loads(p.evaluate('localStorage.vice2'))
   assert len(state['rescued'])==j+1 and not state['bag']
   print(time.strftime('%X'),j+1,r[3],r[5],r[6],state['pts'],flush=True)
  print('PASS',state)
 except Exception:
  print(p.locator('body').inner_text()[-700:]);p.screenshot(path='/tmp/op-fail.jpg');raise
