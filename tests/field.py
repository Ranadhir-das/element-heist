from playwright.sync_api import sync_playwright
import json,os,pathlib,re,time
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':915,'height':412},has_touch=True,is_mobile=True)
 p.set_default_timeout(55000)
 p.on('pageerror',lambda e:print('ERR',e,flush=True))
 p.add_init_script("localStorage.vice2=JSON.stringify({pts:1450,hp:60,briefed:true})")
 p.goto(pathlib.Path('ElementHeist.html').resolve().as_uri())
 def press(s):print(s,flush=True);p.get_by_role('button',name=s,exact=True).first.tap()
 def st():return json.loads(p.evaluate('localStorage.vice2'))
 try:
  press('বাংলা');p.get_by_text(re.compile('তুমি এখন')).first.wait_for();press('English')
  press('Start mission　 →');press('Track Carbon')
  press('Bag & Lab')
  for i in range(4):press('Buy box • 200')
  assert st()['cap']==5 and st()['pts']==650
  assert p.get_by_role('button',name='Buy box • 200').is_disabled()
  press('×');press('Book Taxi');p.locator('.grid').get_by_text('H',exact=True).tap()
  btn=p.get_by_role('button',name=re.compile('^Ride • '))
  cost=int(btn.inner_text().split(' ')[-1]);start=time.monotonic();btn.tap()
  p.get_by_role('button',name='Enter H',exact=True).wait_for()
  print('Trip:',time.monotonic()-start,'seconds. Fare:',cost,'points',flush=True)
  assert st()['pts']==650-cost
  press('Enter H');p.get_by_placeholder('Enter code').fill('1');press('Unlock');press('F1 · H₂O');press('Collect H₂O')
  p.wait_for_timeout(1300);assert '20.0s paused' in p.locator('article').inner_text()
  press('×');press('+5s • 25');assert st()['pts']==625-cost
  p.get_by_text('Scanner offline').wait_for(timeout=60000)
  assert st()['hp']==35 and st()['pts']==600-cost
  print('PASS',st())
 except Exception:
  print(p.locator('body').inner_text()[-800:]);p.screenshot(path='/tmp/field-fail.jpg');raise
