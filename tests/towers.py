from playwright.sync_api import sync_playwright
import json,os,pathlib,re,time
records=json.load(open('node_modules/periodic-table/data.json'))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':680,'height':376})
 p.on('pageerror',lambda e:print('ERR',e,flush=True))
 p.goto(pathlib.Path('ElementHeist.html').resolve().as_uri());p.set_default_timeout(55000)
 def click(s):p.get_by_role('button',name=s,exact=True).first.click()
 try:
  click('Start mission　 →');click('Track Carbon')
  for rec in records[int(os.getenv("BEGIN",1))-1:]:
   z=rec['atomicNumber'];s=rec['symbol']
   click('Map');p.locator('.grid button').first.wait_for()
   assert p.locator('.grid button').count()==118
   p.locator('.grid').get_by_role('button',name=s,exact=True).click()
   p.get_by_text(re.compile(r'\['+s+r'\] · #'+str(z)+r' ·')).first.wait_for()
   click('Fast travel');click('Enter '+s);p.get_by_placeholder('Enter code').fill(str(z));click('Unlock')
   lift=p.get_by_placeholder('Floor number');lift.wait_for()
   top=int(lift.get_attribute('max'));assert 4<=top<=99
   assert p.get_by_text('F0 · '+s,exact=True).count()==1
   lift.fill(str(top));click('Go');click('Exhibit')
   assert ('F'+str(top)) in p.locator('article').inner_text()
   click('×');click('Exit')
   print(time.strftime('%X'),z,s,top,'OK',flush=True)
  print('PASS')
 except Exception:
  print(p.locator('body').inner_text()[-700:]);p.screenshot(path='/tmp/tower-fail.jpg');raise
